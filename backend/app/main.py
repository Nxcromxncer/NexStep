"""
Adaptive Learning Engine — FastAPI Backend
==========================================
"""
import uuid
import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional, Dict, List
import io

from app.algorithms.skill_extractor import SkillExtractor
from app.algorithms.adaptive_engine import AdaptiveLearningEngine
from app.algorithms.skill_graph import get_skill_graph, ROLE_COMPETENCY_MAP, SKILL_CATALOG


# ── Lifespan ──────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Warm up the skill graph and engine on startup
    print("Initializing Skill Knowledge Graph...")
    get_skill_graph()
    print("✓ Skill Knowledge Graph ready")
    app.state.extractor = SkillExtractor()
    app.state.engine = AdaptiveLearningEngine()
    print("✓ Adaptive Learning Engine ready")
    yield
    print("Shutting down...")


app = FastAPI(
    title="Adaptive Learning Engine API",
    version="1.0.0",
    description="AI-driven personalized learning pathway generator",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Models ────────────────────────────────────────────────────────────────────

class AnalyzeTextRequest(BaseModel):
    resume_text: str
    jd_text: str
    target_role: str


class DiagnosticRequest(BaseModel):
    answers: Dict[str, int]   # skill_id → 0-4 (diagnostic score)
    target_role: str


# ── Helpers ───────────────────────────────────────────────────────────────────

def extract_text_from_upload(file_bytes: bytes, filename: str) -> str:
    """Extract text from uploaded file (PDF or text)."""
    if filename.lower().endswith(".pdf"):
        try:
            import pypdf
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
            return text.strip()
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Could not parse PDF: {e}")
    else:
        # Plain text
        try:
            return file_bytes.decode("utf-8")
        except Exception:
            return file_bytes.decode("latin-1")


def pathway_to_dict(pathway) -> dict:
    """Serialize LearningPathway to JSON-safe dict."""
    return {
        "learner_id": pathway.learner_id,
        "role": pathway.role,
        "total_skills": pathway.total_skills,
        "gap_skills_count": pathway.gap_skills_count,
        "strong_skills_count": pathway.strong_skills_count,
        "total_estimated_hours": pathway.total_estimated_hours,
        "adjusted_hours": pathway.adjusted_hours,
        "completion_percentage": pathway.completion_percentage,
        "phases": pathway.phases,
        "modules": [
            {
                "skill_id": m.skill_id,
                "skill_name": m.skill_name,
                "domain": m.domain,
                "subdomain": m.subdomain,
                "difficulty": m.difficulty,
                "priority_score": m.priority_score,
                "estimated_hours": m.estimated_hours,
                "adjusted_hours": m.adjusted_hours,
                "proficiency_gap": m.proficiency_gap,
                "resources": m.resources,
                "prerequisites_met": m.prerequisites_met,
                "phase": m.phase,
                "description": m.description,
                "tags": m.tags,
            }
            for m in pathway.modules
        ],
        "skill_radar": pathway.skill_radar,
        "bkt_profile": pathway.bkt_profile,
        "recommendations": pathway.recommendations,
    }


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/")
async def root():
    return {"status": "ok", "service": "Adaptive Learning Engine"}


@app.get("/api/roles")
async def get_roles():
    """Return all supported target roles."""
    role_display = {
        "software_engineer": "Software Engineer",
        "senior_software_engineer": "Senior Software Engineer",
        "frontend_engineer": "Frontend Engineer",
        "backend_engineer": "Backend Engineer",
        "fullstack_engineer": "Full-Stack Engineer",
        "data_scientist": "Data Scientist",
        "ml_engineer": "ML Engineer",
        "devops_engineer": "DevOps Engineer",
        "cloud_architect": "Cloud Architect",
        "security_engineer": "Security Engineer",
        "product_manager": "Product Manager",
    }
    return {"roles": [{"id": k, "name": v} for k, v in role_display.items()]}


@app.get("/api/skills")
async def get_skills():
    """Return all skills in the knowledge graph."""
    return {"skills": SKILL_CATALOG}


@app.get("/api/diagnostic/questions")
async def get_diagnostic_questions(role: str = "software_engineer"):
    """Return diagnostic quiz questions for a given role."""
    graph = get_skill_graph()
    
    # Get role-relevant skills
    role_skills = list(ROLE_COMPETENCY_MAP.get(role, ROLE_COMPETENCY_MAP["software_engineer"]).keys())
    
    questions = []
    for skill_id in role_skills[:12]:   # max 12 questions
        node = graph.get_skill(skill_id)
        if not node:
            continue
        questions.append({
            "skill_id": skill_id,
            "skill_name": node.name,
            "domain": node.domain,
            "question": f"How would you rate your proficiency in {node.name}?",
            "options": [
                {"value": 0, "label": "No experience"},
                {"value": 1, "label": "Basic familiarity"},
                {"value": 2, "label": "Can use independently"},
                {"value": 3, "label": "Advanced / production experience"},
                {"value": 4, "label": "Expert / can teach others"},
            ],
        })
    return {"questions": questions, "role": role}


@app.post("/api/analyze/text")
async def analyze_text(request: AnalyzeTextRequest):
    """Analyze resume text + JD text and return pathway."""
    extractor: SkillExtractor = app.state.extractor
    engine: AdaptiveLearningEngine = app.state.engine

    resume_result, jd_result = await asyncio.gather(
        extractor.extract_from_resume(request.resume_text),
        extractor.extract_from_jd(request.jd_text),
    )

    # Merge JD extraction with role requirements
    jd_proficiency = jd_result.skill_proficiency
    role_inferred = jd_result.role_titles[0] if jd_result.role_titles else request.target_role

    # Use resume proficiency as current skills
    pathway = engine.generate_pathway(
        learner_id=str(uuid.uuid4()),
        raw_proficiency=resume_result.skill_proficiency,
        target_role=role_inferred,
        signal_confidence=resume_result.confidence,
    )

    return {
        "pathway": pathway_to_dict(pathway),
        "extraction": {
            "resume": {
                "skills_found": len(resume_result.skill_proficiency),
                "raw_skills": resume_result.raw_skills_found[:15],
                "experience_years": resume_result.experience_years,
                "seniority": resume_result.seniority_level,
                "role_titles": resume_result.role_titles,
                "education": resume_result.education,
                "method": resume_result.method,
                "confidence": resume_result.confidence,
            },
            "jd": {
                "skills_required": len(jd_result.skill_proficiency),
                "raw_skills": jd_result.raw_skills_found[:15],
                "seniority": jd_result.seniority_level,
                "role_titles": jd_result.role_titles,
                "method": jd_result.method,
            },
        },
    }


@app.post("/api/analyze/upload")
async def analyze_upload(
    target_role: str = Form(...),
    resume: Optional[UploadFile] = File(None),
    job_description: Optional[UploadFile] = File(None),
    resume_text: Optional[str] = Form(None),
    jd_text: Optional[str] = Form(None),
):
    """Analyze uploaded files (PDF or text) and return pathway."""
    extractor: SkillExtractor = app.state.extractor
    engine: AdaptiveLearningEngine = app.state.engine

    # Extract text from files or use provided text
    if resume:
        file_bytes = await resume.read()
        resume_text = extract_text_from_upload(file_bytes, resume.filename)
    elif not resume_text:
        raise HTTPException(status_code=400, detail="Resume file or text required")

    if job_description:
        file_bytes = await job_description.read()
        jd_text = extract_text_from_upload(file_bytes, job_description.filename)
    elif not jd_text:
        jd_text = ""   # JD optional if target_role is provided

    resume_result, jd_result = await asyncio.gather(
        extractor.extract_from_resume(resume_text),
        extractor.extract_from_jd(jd_text) if jd_text else asyncio.sleep(0),
    )

    if jd_result is None or not hasattr(jd_result, 'skill_proficiency'):
        jd_result = type("JDResult", (), {"skill_proficiency": {}, "raw_skills_found": [], "seniority_level": "mid", "role_titles": [], "method": "none"})()

    role_for_pathway = jd_result.role_titles[0] if getattr(jd_result, 'role_titles', []) else target_role
    
    pathway = engine.generate_pathway(
        learner_id=str(uuid.uuid4()),
        raw_proficiency=resume_result.skill_proficiency,
        target_role=role_for_pathway,
        signal_confidence=resume_result.confidence,
    )

    return {
        "pathway": pathway_to_dict(pathway),
        "extraction": {
            "resume": {
                "skills_found": len(resume_result.skill_proficiency),
                "raw_skills": resume_result.raw_skills_found[:15],
                "experience_years": resume_result.experience_years,
                "seniority": resume_result.seniority_level,
                "role_titles": resume_result.role_titles,
                "education": resume_result.education,
                "method": resume_result.method,
                "confidence": resume_result.confidence,
            },
            "jd": {
                "skills_required": len(jd_result.skill_proficiency),
                "raw_skills": getattr(jd_result, "raw_skills_found", [])[:15],
                "seniority": getattr(jd_result, "seniority_level", "mid"),
                "method": getattr(jd_result, "method", "none"),
            },
        },
    }


@app.post("/api/analyze/diagnostic")
async def analyze_diagnostic(request: DiagnosticRequest):
    """Generate pathway from diagnostic quiz answers."""
    engine: AdaptiveLearningEngine = app.state.engine

    # Convert 0-4 diagnostic scores to 0-1 proficiency
    raw_proficiency = {
        skill_id: score / 4.0
        for skill_id, score in request.answers.items()
    }

    pathway = engine.generate_pathway(
        learner_id=str(uuid.uuid4()),
        raw_proficiency=raw_proficiency,
        target_role=request.target_role,
        signal_confidence=0.9,   # diagnostic is highly reliable
    )

    return {"pathway": pathway_to_dict(pathway)}


@app.get("/api/health")
async def health():
    graph = get_skill_graph()
    return {
        "status": "healthy",
        "skills_in_graph": len(graph.skill_map),
        "edges_in_graph": graph.graph.number_of_edges(),
        "roles_supported": len(ROLE_COMPETENCY_MAP),
    }
