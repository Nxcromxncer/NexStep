"""
Intelligent Skill Extractor
============================
Two-stage extraction pipeline:
  Stage 1: LLM (Groq/Claude) — semantic understanding of resume + JD
  Stage 2: Pattern matching + keyword taxonomy — deterministic fallback

Outputs: {skill_id: proficiency_0_to_1} for both resume and JD,
plus inferred experience signals (years, role titles, projects).
"""

import re
import json
import os
import httpx
from typing import Dict, List, Tuple, Optional
from dataclasses import dataclass

from .skill_graph import SKILL_CATALOG, ROLE_COMPETENCY_MAP, get_skill_graph


# ─────────────────────────────────────────────────────────────────────────────
#  SKILL SYNONYM DICTIONARY
#  Maps common resume/JD terms → canonical skill IDs
# ─────────────────────────────────────────────────────────────────────────────

SKILL_SYNONYMS: Dict[str, str] = {
    # Python
    "python": "python_basics", "python3": "python_basics",
    "django": "python_adv", "flask": "python_adv", "fastapi": "python_adv",
    "asyncio": "python_adv", "celery": "python_adv", "pytest": "python_testing",
    "unittest": "python_testing",
    # JavaScript
    "javascript": "js_basics", "js": "js_basics", "es6": "js_basics",
    "typescript": "ts_basics", "ts": "ts_basics",
    "react": "react", "react.js": "react", "reactjs": "react", "hooks": "react",
    "next.js": "nextjs", "nextjs": "nextjs",
    "node.js": "node_basics", "nodejs": "node_basics", "express": "node_basics",
    "express.js": "node_basics",
    # Databases
    "sql": "sql_basics", "mysql": "sql_basics", "postgresql": "sql_basics",
    "postgres": "sql_basics", "sqlite": "sql_basics",
    "query optimization": "sql_adv", "indexing": "sql_adv", "stored procedures": "sql_adv",
    "mongodb": "nosql", "redis": "nosql", "elasticsearch": "nosql", "cassandra": "nosql",
    "database design": "db_design", "erd": "db_design", "normalization": "db_design",
    "schema design": "db_design",
    # APIs
    "rest": "rest_api", "restful": "rest_api", "api": "rest_api",
    "openapi": "rest_api", "swagger": "rest_api",
    "graphql": "graphql",
    # Architecture
    "system design": "system_design", "distributed systems": "system_design",
    "scalability": "system_design", "high availability": "system_design",
    "microservices": "microservices", "service mesh": "microservices",
    "event-driven": "microservices", "kafka": "microservices",
    # DevOps
    "git": "git", "github": "git", "gitlab": "git", "version control": "git",
    "docker": "docker", "containers": "docker", "dockerfile": "docker",
    "kubernetes": "kubernetes", "k8s": "kubernetes", "helm": "kubernetes",
    "ci/cd": "ci_cd", "cicd": "ci_cd", "github actions": "ci_cd",
    "jenkins": "ci_cd", "gitlab ci": "ci_cd", "circle ci": "ci_cd",
    "aws": "aws_basics", "amazon web services": "aws_basics",
    "ec2": "aws_basics", "s3": "aws_basics", "lambda": "aws_basics",
    "eks": "aws_adv", "ecs": "aws_adv", "cdk": "aws_adv", "sqs": "aws_adv",
    "terraform": "terraform", "pulumi": "terraform", "infrastructure as code": "terraform",
    "linux": "linux_sys", "bash": "linux_sys", "shell scripting": "linux_sys",
    "ubuntu": "linux_sys", "centos": "linux_sys",
    "prometheus": "monitoring", "grafana": "monitoring", "datadog": "monitoring",
    "splunk": "monitoring", "elk": "monitoring", "observability": "monitoring",
    # Data Science
    "statistics": "math_stats", "probability": "math_stats", "bayesian": "math_stats",
    "linear algebra": "linear_algebra", "matrices": "linear_algebra",
    "pandas": "pandas_numpy", "numpy": "pandas_numpy", "scipy": "pandas_numpy",
    "matplotlib": "data_viz", "seaborn": "data_viz", "plotly": "data_viz",
    "tableau": "data_viz", "power bi": "data_viz",
    "machine learning": "ml_basics", "ml": "ml_basics", "scikit-learn": "ml_basics",
    "sklearn": "ml_basics", "random forest": "ml_basics", "xgboost": "ml_basics",
    "deep learning": "deep_learning", "neural networks": "deep_learning",
    "pytorch": "deep_learning", "tensorflow": "deep_learning", "keras": "deep_learning",
    "nlp": "nlp", "natural language processing": "nlp", "bert": "nlp",
    "transformers": "nlp", "hugging face": "nlp", "llm": "nlp",
    "mlops": "mlops", "mlflow": "mlops", "model deployment": "mlops",
    "feature engineering": "feature_eng", "feature selection": "feature_eng",
    # Security
    "security": "sec_fundamentals", "cybersecurity": "sec_fundamentals",
    "information security": "sec_fundamentals",
    "network security": "network_sec", "firewall": "network_sec",
    "owasp": "web_sec", "web security": "web_sec", "xss": "web_sec",
    "sql injection": "web_sec", "csrf": "web_sec",
    "penetration testing": "pentest", "ethical hacking": "pentest",
    "cryptography": "cryptography", "tls": "cryptography", "ssl": "cryptography",
    # Practices
    "agile": "agile_scrum", "scrum": "agile_scrum", "kanban": "agile_scrum",
    "jira": "agile_scrum",
    "product management": "product_mgmt", "roadmap": "product_mgmt",
    "code review": "code_review", "pair programming": "code_review",
    "clean code": "code_review", "solid": "code_review",
    "performance optimization": "perf_opt", "profiling": "perf_opt",
    "caching": "perf_opt",
    "secure coding": "security_swe", "devsecops": "security_swe",
    # OOP/FP
    "object oriented": "oop", "oop": "oop", "design patterns": "oop",
    "solid principles": "oop",
    "functional programming": "fp", "functional": "fp",
    "data structures": "data_structs", "algorithms": "prog_logic",
    "problem solving": "prog_logic",
    "technical writing": "tech_writing", "documentation": "tech_writing",
}

# Experience level → proficiency mapping
EXPERIENCE_PROFICIENCY = {
    "intern":         0.2,
    "junior":         0.35,
    "mid":            0.55,
    "mid-level":      0.55,
    "intermediate":   0.55,
    "senior":         0.75,
    "lead":           0.85,
    "principal":      0.90,
    "staff":          0.90,
    "architect":      0.88,
    "expert":         0.90,
}

YEARS_TO_PROFICIENCY = {
    0:   0.10,
    1:   0.30,
    2:   0.45,
    3:   0.60,
    4:   0.70,
    5:   0.78,
    7:   0.85,
    10:  0.90,
}


@dataclass
class ExtractionResult:
    skill_proficiency: Dict[str, float]   # skill_id → 0-1
    raw_skills_found: List[str]           # skill names before mapping
    experience_years: Optional[float]
    seniority_level: str
    role_titles: List[str]
    education: List[str]
    confidence: float                     # 0-1 extraction confidence
    method: str                           # "llm" or "pattern"


class SkillExtractor:
    """
    Two-stage intelligent skill extractor.
    LLM stage uses Groq (llama-3.3-70b) for semantic understanding.
    Fallback: deterministic pattern matching on synonym dictionary.
    """

    def __init__(self):
        self.graph = get_skill_graph()
        self.groq_api_key = os.environ.get("GROQ_API_KEY", "")
        self.groq_model = "llama-3.3-70b-versatile"

    async def extract_from_resume(self, resume_text: str) -> ExtractionResult:
        """Extract skills and proficiency from resume text."""
        # Try LLM first
        if self.groq_api_key:
            try:
                return await self._llm_extract(resume_text, doc_type="resume")
            except Exception as e:
                print(f"LLM extraction failed, falling back to pattern: {e}")

        return self._pattern_extract(resume_text, doc_type="resume")

    async def extract_from_jd(self, jd_text: str) -> ExtractionResult:
        """Extract required skills from job description."""
        if self.groq_api_key:
            try:
                return await self._llm_extract(jd_text, doc_type="job_description")
            except Exception as e:
                print(f"LLM extraction failed, falling back to pattern: {e}")

        return self._pattern_extract(jd_text, doc_type="job_description")

    async def _llm_extract(self, text: str, doc_type: str) -> ExtractionResult:
        """Use Groq LLM for semantic skill extraction."""
        skill_list = [{"id": s["id"], "name": s["name"], "tags": s.get("tags", [])} for s in SKILL_CATALOG]

        if doc_type == "resume":
            system_prompt = """You are an expert technical recruiter and skills analyst. 
Extract technical skills from the resume and estimate proficiency levels.
Return ONLY valid JSON, no markdown, no explanation."""
            user_prompt = f"""Analyze this resume and extract skills.

Available skill IDs to map to:
{json.dumps(skill_list[:40], indent=2)}

For each skill found, estimate proficiency 0.0-1.0 based on:
- Years of experience mentioned
- Project complexity
- Seniority level indicated  
- Depth of description

Also extract: experience_years (total), seniority_level (junior/mid/senior/lead), 
role_titles (list of job titles), education (list of degrees/certifications).

Return JSON:
{{
  "skill_proficiency": {{"skill_id": 0.0-1.0, ...}},
  "raw_skills_found": ["skill names exactly as mentioned"],
  "experience_years": 3.5,
  "seniority_level": "mid",
  "role_titles": ["Software Engineer"],
  "education": ["B.S. Computer Science"],
  "confidence": 0.85
}}

Resume:
{text[:3000]}"""

        else:  # job_description
            system_prompt = """You are an expert at parsing job descriptions to identify required skills.
Return ONLY valid JSON, no markdown."""
            user_prompt = f"""Parse this job description and identify required skills with their importance levels.

Available skill IDs:
{json.dumps(skill_list[:40], indent=2)}

For each required skill, set proficiency 0.0-1.0 (how advanced it must be for this role).
Also identify: seniority_level from the JD, role_titles (the job title).

Return JSON:
{{
  "skill_proficiency": {{"skill_id": 0.0-1.0}},
  "raw_skills_found": ["exact skill terms from JD"],
  "experience_years": null,
  "seniority_level": "senior",
  "role_titles": ["Senior Backend Engineer"],
  "education": [],
  "confidence": 0.9
}}

Job Description:
{text[:3000]}"""

        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {self.groq_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": self.groq_model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.1,
                    "max_tokens": 1500,
                },
            )
            response.raise_for_status()
            data = response.json()
            content = data["choices"][0]["message"]["content"]

        # Parse JSON from response
        content = re.sub(r"```json\n?|```\n?", "", content).strip()
        parsed = json.loads(content)

        # Validate and merge with pattern extraction for completeness
        pattern_result = self._pattern_extract(text, doc_type)

        # Merge: LLM takes priority, pattern fills gaps
        merged_skills = dict(pattern_result.skill_proficiency)
        merged_skills.update(parsed.get("skill_proficiency", {}))

        return ExtractionResult(
            skill_proficiency=merged_skills,
            raw_skills_found=parsed.get("raw_skills_found", []),
            experience_years=parsed.get("experience_years"),
            seniority_level=parsed.get("seniority_level", "mid"),
            role_titles=parsed.get("role_titles", []),
            education=parsed.get("education", []),
            confidence=parsed.get("confidence", 0.8),
            method="llm",
        )

    def _pattern_extract(self, text: str, doc_type: str) -> ExtractionResult:
        """Deterministic pattern matching extraction."""
        text_lower = text.lower()
        skill_proficiency: Dict[str, float] = {}

        # ── Step 1: Detect seniority and years ────────────────────────────
        seniority = "mid"
        for level, _ in EXPERIENCE_PROFICIENCY.items():
            if re.search(r'\b' + level + r'\b', text_lower):
                seniority = level
                break

        # Years of experience
        years_match = re.findall(
            r'(\d+(?:\.\d+)?)\s*\+?\s*years?\s+(?:of\s+)?experience',
            text_lower
        )
        experience_years = float(years_match[0]) if years_match else None

        base_proficiency = EXPERIENCE_PROFICIENCY.get(seniority, 0.5)
        if experience_years:
            years_floor = sorted(YEARS_TO_PROFICIENCY.keys())
            for y in reversed(years_floor):
                if experience_years >= y:
                    base_proficiency = max(base_proficiency, YEARS_TO_PROFICIENCY[y])
                    break

        # ── Step 2: Match skills from synonym dictionary ──────────────────
        found_skills: Dict[str, int] = {}   # skill_id → mention count
        raw_found: List[str] = []

        for term, skill_id in SKILL_SYNONYMS.items():
            if re.search(r'\b' + re.escape(term) + r'\b', text_lower):
                found_skills[skill_id] = found_skills.get(skill_id, 0) + 1
                raw_found.append(term)

        # ── Step 3: Context-aware proficiency boosting ────────────────────
        for skill_id, mentions in found_skills.items():
            node = self.graph.get_skill(skill_id)
            if not node:
                continue

            prof = base_proficiency

            # Boost for multiple mentions (depth signal)
            prof += min(0.1, mentions * 0.03)

            # Check for proficiency qualifiers near the skill
            skill_name_lower = node.name.lower()
            skill_terms = [skill_id.replace("_", " ")] + node.tags[:3]

            for term in skill_terms:
                # Check for advanced/expert qualifiers
                try:
                    escaped_term = re.escape(term)
                    adv_pat = r'(advanced|expert|deep|extensive|proficient|strong)' + r'\s+' + escaped_term
                    if re.search(adv_pat, text_lower):
                        prof = min(1.0, prof + 0.15)
                except re.error:
                    pass

                # Check for basic/beginner qualifiers
                try:
                    basic_pat = r'(basic|beginner|familiar|exposure|introductory)' + r'\s+' + escaped_term
                    if re.search(basic_pat, text_lower):
                        prof = max(0.1, prof - 0.2)
                except re.error:
                    pass

                # Check for "years" near skill
                try:
                    near_years = re.findall(
                        r'(\d+)\+?\s*years?\s+' + escaped_term + r'|' + escaped_term + r'\s+(\d+)\+?\s*years?',
                        text_lower
                    )
                except re.error:
                    near_years = []
                if near_years:
                    skill_years = float(near_years[0][0] or near_years[0][1])
                    for y in reversed(sorted(YEARS_TO_PROFICIENCY.keys())):
                        if skill_years >= y:
                            prof = max(prof, YEARS_TO_PROFICIENCY[y] * 0.9)
                            break

            skill_proficiency[skill_id] = round(min(1.0, max(0.05, prof)), 3)

        # ── Step 4: Extract role titles ────────────────────────────────────
        title_patterns = [
            r'(?:position|role|title|worked as)[:\s]+([A-Z][a-zA-Z\s]+Engineer|Developer|Analyst|Scientist|Manager|Architect)',
            r'^([A-Z][a-zA-Z\s]+(Engineer|Developer|Analyst|Scientist|Manager|Architect))',
        ]
        role_titles = []
        for pattern in title_patterns:
            matches = re.findall(pattern, text, re.MULTILINE)
            role_titles.extend([m if isinstance(m, str) else m[-1] for m in matches[:3]])

        # ── Step 5: Extract education ─────────────────────────────────────
        edu_patterns = [
            r'(B\.?S\.?|B\.?E\.?|B\.?Tech\.?|M\.?S\.?|M\.?E\.?|M\.?Tech\.?|Ph\.?D\.?)\s+(?:in\s+)?([A-Z][a-zA-Z\s]+)',
            r'(Bachelor|Master|Doctor)[a-z]*\s+(?:of\s+)?([A-Z][a-zA-Z\s]+)',
        ]
        education = []
        for pattern in edu_patterns:
            matches = re.findall(pattern, text)
            education.extend([f"{m[0]} {m[1]}" for m in matches[:3]])

        raw_found_unique = list(dict.fromkeys(raw_found))

        # JD: for job descriptions, scale proficiencies (these are requirements, not current skills)
        if doc_type == "job_description":
            skill_proficiency = {k: min(1.0, v * 1.1) for k, v in skill_proficiency.items()}

        return ExtractionResult(
            skill_proficiency=skill_proficiency,
            raw_skills_found=raw_found_unique[:30],
            experience_years=experience_years,
            seniority_level=seniority,
            role_titles=role_titles[:5],
            education=education[:5],
            confidence=0.65 if skill_proficiency else 0.2,
            method="pattern",
        )

    def compute_gap(
        self,
        resume_extraction: ExtractionResult,
        jd_extraction: ExtractionResult,
    ) -> Tuple[Dict[str, float], Dict[str, float], Dict[str, float]]:
        """
        Compute skill gap between resume and JD.
        Returns: (gap_map, strong_map, all_skills_map)
        """
        resume_skills = resume_extraction.skill_proficiency
        jd_skills = jd_extraction.skill_proficiency

        gap_map = {}
        strong_map = {}
        all_map = {}

        for skill_id, required in jd_skills.items():
            current = resume_skills.get(skill_id, 0.0)
            gap = max(0, required - current)
            all_map[skill_id] = {"current": current, "required": required, "gap": gap}
            if gap > 0.05:
                gap_map[skill_id] = gap
            else:
                strong_map[skill_id] = current

        return gap_map, strong_map, all_map
