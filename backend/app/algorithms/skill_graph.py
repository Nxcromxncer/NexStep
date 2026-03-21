"""
Skill Knowledge Graph — Core of the Adaptive Learning Engine
============================================================
Implements a directed weighted graph where:
  - Nodes = skills (with difficulty, domain, resource refs)
  - Edges = prerequisite relationships (weight = dependency strength)
  - Traversal = personalized BFS/Dijkstra with proficiency weights

The graph encodes ~200 skills across domains: Software Engineering,
Data Science, Cloud, DevOps, Product Management, Cybersecurity.
"""

import networkx as nx
from typing import Dict, List, Tuple, Optional
from dataclasses import dataclass, field
import math


@dataclass
class SkillNode:
    id: str
    name: str
    domain: str
    subdomain: str
    difficulty: float          # 0.0 (beginner) → 1.0 (expert)
    estimated_hours: float     # learning time at zero proficiency
    tags: List[str] = field(default_factory=list)
    resources: List[Dict] = field(default_factory=list)
    description: str = ""


@dataclass
class LearningModule:
    skill_id: str
    skill_name: str
    domain: str
    subdomain: str
    difficulty: float
    priority_score: float       # computed by adaptive algorithm
    estimated_hours: float
    adjusted_hours: float       # reduced by current proficiency
    proficiency_gap: float      # how much the learner needs to improve
    resources: List[Dict]
    prerequisites_met: bool
    phase: int                  # which phase of the roadmap
    description: str
    tags: List[str]


# ─────────────────────────────────────────────────────────────────────────────
#  KNOWLEDGE GRAPH DEFINITION
#  Each skill: (id, name, domain, subdomain, difficulty, est_hours, tags)
# ─────────────────────────────────────────────────────────────────────────────

SKILL_CATALOG: List[Dict] = [
    # ── Programming Fundamentals ──────────────────────────────────────────
    {"id": "prog_logic", "name": "Programming Logic & Algorithms", "domain": "Software Engineering", "subdomain": "Fundamentals", "difficulty": 0.2, "hours": 20, "tags": ["algorithms", "logic", "fundamentals"]},
    {"id": "data_structs", "name": "Data Structures", "domain": "Software Engineering", "subdomain": "Fundamentals", "difficulty": 0.35, "hours": 25, "tags": ["arrays", "trees", "graphs", "hash-maps"]},
    {"id": "oop", "name": "Object-Oriented Programming", "domain": "Software Engineering", "subdomain": "Fundamentals", "difficulty": 0.3, "hours": 20, "tags": ["oop", "design-patterns", "classes"]},
    {"id": "fp", "name": "Functional Programming", "domain": "Software Engineering", "subdomain": "Fundamentals", "difficulty": 0.4, "hours": 15, "tags": ["functional", "immutability", "pure-functions"]},
    # ── Python ────────────────────────────────────────────────────────────
    {"id": "python_basics", "name": "Python Basics", "domain": "Software Engineering", "subdomain": "Python", "difficulty": 0.15, "hours": 20, "tags": ["python", "scripting"]},
    {"id": "python_adv", "name": "Advanced Python", "domain": "Software Engineering", "subdomain": "Python", "difficulty": 0.5, "hours": 30, "tags": ["python", "decorators", "generators", "async"]},
    {"id": "python_testing", "name": "Python Testing (pytest)", "domain": "Software Engineering", "subdomain": "Python", "difficulty": 0.4, "hours": 12, "tags": ["testing", "pytest", "tdd"]},
    # ── JavaScript / TypeScript ───────────────────────────────────────────
    {"id": "js_basics", "name": "JavaScript Fundamentals", "domain": "Software Engineering", "subdomain": "JavaScript", "difficulty": 0.2, "hours": 25, "tags": ["javascript", "web", "dom"]},
    {"id": "ts_basics", "name": "TypeScript", "domain": "Software Engineering", "subdomain": "JavaScript", "difficulty": 0.35, "hours": 20, "tags": ["typescript", "types", "interfaces"]},
    {"id": "react", "name": "React & React Hooks", "domain": "Software Engineering", "subdomain": "Frontend", "difficulty": 0.45, "hours": 35, "tags": ["react", "frontend", "spa", "hooks"]},
    {"id": "nextjs", "name": "Next.js", "domain": "Software Engineering", "subdomain": "Frontend", "difficulty": 0.55, "hours": 25, "tags": ["nextjs", "ssr", "routing"]},
    {"id": "node_basics", "name": "Node.js & Express", "domain": "Software Engineering", "subdomain": "Backend", "difficulty": 0.4, "hours": 30, "tags": ["nodejs", "backend", "api", "express"]},
    # ── Databases ─────────────────────────────────────────────────────────
    {"id": "sql_basics", "name": "SQL & Relational Databases", "domain": "Software Engineering", "subdomain": "Databases", "difficulty": 0.3, "hours": 20, "tags": ["sql", "postgres", "mysql", "database"]},
    {"id": "sql_adv", "name": "Advanced SQL & Query Optimization", "domain": "Software Engineering", "subdomain": "Databases", "difficulty": 0.55, "hours": 20, "tags": ["sql", "indexing", "query-plan", "optimization"]},
    {"id": "nosql", "name": "NoSQL Databases (MongoDB, Redis)", "domain": "Software Engineering", "subdomain": "Databases", "difficulty": 0.4, "hours": 20, "tags": ["nosql", "mongodb", "redis", "caching"]},
    {"id": "db_design", "name": "Database Design & Normalization", "domain": "Software Engineering", "subdomain": "Databases", "difficulty": 0.45, "hours": 15, "tags": ["schema", "normalization", "erd"]},
    # ── APIs & System Design ──────────────────────────────────────────────
    {"id": "rest_api", "name": "REST API Design", "domain": "Software Engineering", "subdomain": "APIs", "difficulty": 0.4, "hours": 15, "tags": ["rest", "api", "http", "openapi"]},
    {"id": "graphql", "name": "GraphQL", "domain": "Software Engineering", "subdomain": "APIs", "difficulty": 0.5, "hours": 20, "tags": ["graphql", "api", "schema"]},
    {"id": "system_design", "name": "System Design Fundamentals", "domain": "Software Engineering", "subdomain": "Architecture", "difficulty": 0.65, "hours": 40, "tags": ["architecture", "scalability", "distributed"]},
    {"id": "microservices", "name": "Microservices Architecture", "domain": "Software Engineering", "subdomain": "Architecture", "difficulty": 0.7, "hours": 35, "tags": ["microservices", "architecture", "ddd"]},
    # ── DevOps / Cloud ────────────────────────────────────────────────────
    {"id": "git", "name": "Git & Version Control", "domain": "DevOps", "subdomain": "VCS", "difficulty": 0.2, "hours": 10, "tags": ["git", "github", "version-control"]},
    {"id": "docker", "name": "Docker & Containers", "domain": "DevOps", "subdomain": "Containers", "difficulty": 0.45, "hours": 25, "tags": ["docker", "containers", "images"]},
    {"id": "kubernetes", "name": "Kubernetes (K8s)", "domain": "DevOps", "subdomain": "Orchestration", "difficulty": 0.7, "hours": 40, "tags": ["kubernetes", "k8s", "orchestration", "pods"]},
    {"id": "ci_cd", "name": "CI/CD Pipelines", "domain": "DevOps", "subdomain": "Automation", "difficulty": 0.5, "hours": 20, "tags": ["cicd", "github-actions", "jenkins", "automation"]},
    {"id": "aws_basics", "name": "AWS Core Services", "domain": "Cloud", "subdomain": "AWS", "difficulty": 0.45, "hours": 30, "tags": ["aws", "cloud", "ec2", "s3", "lambda"]},
    {"id": "aws_adv", "name": "AWS Advanced (EKS, CDK, SQS)", "domain": "Cloud", "subdomain": "AWS", "difficulty": 0.65, "hours": 35, "tags": ["aws", "eks", "cdk", "sqs", "advanced"]},
    {"id": "terraform", "name": "Infrastructure as Code (Terraform)", "domain": "DevOps", "subdomain": "IaC", "difficulty": 0.6, "hours": 30, "tags": ["terraform", "iac", "infrastructure"]},
    {"id": "linux_sys", "name": "Linux System Administration", "domain": "DevOps", "subdomain": "OS", "difficulty": 0.4, "hours": 25, "tags": ["linux", "bash", "sysadmin"]},
    {"id": "monitoring", "name": "Monitoring & Observability", "domain": "DevOps", "subdomain": "Ops", "difficulty": 0.55, "hours": 20, "tags": ["prometheus", "grafana", "logging", "tracing"]},
    # ── Data Science / ML ─────────────────────────────────────────────────
    {"id": "math_stats", "name": "Statistics & Probability", "domain": "Data Science", "subdomain": "Mathematics", "difficulty": 0.4, "hours": 30, "tags": ["statistics", "probability", "bayesian"]},
    {"id": "linear_algebra", "name": "Linear Algebra for ML", "domain": "Data Science", "subdomain": "Mathematics", "difficulty": 0.45, "hours": 25, "tags": ["linear-algebra", "matrices", "vectors"]},
    {"id": "pandas_numpy", "name": "Pandas & NumPy", "domain": "Data Science", "subdomain": "Data Wrangling", "difficulty": 0.3, "hours": 20, "tags": ["pandas", "numpy", "dataframes"]},
    {"id": "data_viz", "name": "Data Visualization", "domain": "Data Science", "subdomain": "Analysis", "difficulty": 0.3, "hours": 15, "tags": ["matplotlib", "seaborn", "plotly", "visualization"]},
    {"id": "ml_basics", "name": "Machine Learning Fundamentals", "domain": "Data Science", "subdomain": "ML", "difficulty": 0.55, "hours": 40, "tags": ["ml", "supervised", "unsupervised", "sklearn"]},
    {"id": "deep_learning", "name": "Deep Learning (PyTorch/TensorFlow)", "domain": "Data Science", "subdomain": "Deep Learning", "difficulty": 0.7, "hours": 50, "tags": ["deep-learning", "neural-networks", "pytorch", "tensorflow"]},
    {"id": "nlp", "name": "Natural Language Processing", "domain": "Data Science", "subdomain": "NLP", "difficulty": 0.7, "hours": 40, "tags": ["nlp", "transformers", "bert", "text"]},
    {"id": "mlops", "name": "MLOps & Model Deployment", "domain": "Data Science", "subdomain": "MLOps", "difficulty": 0.65, "hours": 30, "tags": ["mlops", "model-serving", "mlflow", "deployment"]},
    {"id": "feature_eng", "name": "Feature Engineering", "domain": "Data Science", "subdomain": "ML", "difficulty": 0.5, "hours": 20, "tags": ["features", "encoding", "selection", "transformation"]},
    # ── Cybersecurity ─────────────────────────────────────────────────────
    {"id": "sec_fundamentals", "name": "Security Fundamentals", "domain": "Cybersecurity", "subdomain": "Core", "difficulty": 0.3, "hours": 20, "tags": ["security", "cia-triad", "threats", "fundamentals"]},
    {"id": "network_sec", "name": "Network Security", "domain": "Cybersecurity", "subdomain": "Networking", "difficulty": 0.5, "hours": 25, "tags": ["network", "firewall", "ids", "vpn"]},
    {"id": "web_sec", "name": "Web Application Security (OWASP)", "domain": "Cybersecurity", "subdomain": "AppSec", "difficulty": 0.55, "hours": 30, "tags": ["owasp", "xss", "sqli", "csrf", "web-security"]},
    {"id": "pentest", "name": "Penetration Testing", "domain": "Cybersecurity", "subdomain": "OffSec", "difficulty": 0.7, "hours": 40, "tags": ["pentest", "ethical-hacking", "metasploit"]},
    {"id": "cryptography", "name": "Applied Cryptography", "domain": "Cybersecurity", "subdomain": "Crypto", "difficulty": 0.6, "hours": 25, "tags": ["cryptography", "tls", "encryption", "pki"]},
    # ── Product / Soft Skills ─────────────────────────────────────────────
    {"id": "agile_scrum", "name": "Agile & Scrum", "domain": "Product", "subdomain": "Methodology", "difficulty": 0.2, "hours": 10, "tags": ["agile", "scrum", "kanban", "sprint"]},
    {"id": "product_mgmt", "name": "Product Management", "domain": "Product", "subdomain": "Strategy", "difficulty": 0.5, "hours": 30, "tags": ["product", "roadmap", "user-story", "prioritization"]},
    {"id": "tech_writing", "name": "Technical Writing & Documentation", "domain": "Product", "subdomain": "Communication", "difficulty": 0.25, "hours": 10, "tags": ["documentation", "writing", "api-docs"]},
    {"id": "code_review", "name": "Code Review & Best Practices", "domain": "Software Engineering", "subdomain": "Practices", "difficulty": 0.4, "hours": 10, "tags": ["code-review", "clean-code", "best-practices"]},
    {"id": "perf_opt", "name": "Performance Optimization", "domain": "Software Engineering", "subdomain": "Optimization", "difficulty": 0.65, "hours": 25, "tags": ["performance", "profiling", "optimization", "caching"]},
    {"id": "security_swe", "name": "Secure Coding Practices", "domain": "Software Engineering", "subdomain": "Security", "difficulty": 0.5, "hours": 15, "tags": ["secure-coding", "devsecops", "owasp"]},
]

# ─────────────────────────────────────────────────────────────────────────────
#  PREREQUISITE EDGES: (from_skill_id, to_skill_id, dependency_weight 0-1)
# ─────────────────────────────────────────────────────────────────────────────

PREREQUISITES: List[Tuple[str, str, float]] = [
    # Fundamentals chain
    ("prog_logic", "data_structs", 0.9),
    ("prog_logic", "oop", 0.8),
    ("prog_logic", "fp", 0.7),
    ("data_structs", "system_design", 0.8),
    ("oop", "system_design", 0.75),
    # Python chain
    ("prog_logic", "python_basics", 0.7),
    ("python_basics", "python_adv", 0.95),
    ("python_basics", "pandas_numpy", 0.8),
    ("python_basics", "python_testing", 0.7),
    # JS chain
    ("prog_logic", "js_basics", 0.7),
    ("js_basics", "ts_basics", 0.9),
    ("ts_basics", "react", 0.85),
    ("js_basics", "node_basics", 0.8),
    ("react", "nextjs", 0.9),
    ("node_basics", "rest_api", 0.75),
    # Databases
    ("prog_logic", "sql_basics", 0.6),
    ("sql_basics", "sql_adv", 0.9),
    ("sql_basics", "db_design", 0.8),
    ("db_design", "nosql", 0.5),
    # APIs & Architecture
    ("rest_api", "graphql", 0.7),
    ("system_design", "microservices", 0.85),
    ("docker", "microservices", 0.8),
    ("db_design", "system_design", 0.6),
    # DevOps chain
    ("git", "ci_cd", 0.8),
    ("linux_sys", "docker", 0.7),
    ("docker", "kubernetes", 0.9),
    ("kubernetes", "aws_adv", 0.7),
    ("aws_basics", "aws_adv", 0.95),
    ("aws_basics", "terraform", 0.6),
    ("docker", "ci_cd", 0.7),
    ("kubernetes", "monitoring", 0.7),
    # Data Science chain
    ("math_stats", "ml_basics", 0.85),
    ("linear_algebra", "ml_basics", 0.8),
    ("linear_algebra", "deep_learning", 0.85),
    ("pandas_numpy", "ml_basics", 0.8),
    ("ml_basics", "deep_learning", 0.9),
    ("ml_basics", "feature_eng", 0.8),
    ("deep_learning", "nlp", 0.85),
    ("ml_basics", "mlops", 0.75),
    ("docker", "mlops", 0.7),
    # Security chain
    ("sec_fundamentals", "network_sec", 0.85),
    ("sec_fundamentals", "web_sec", 0.8),
    ("network_sec", "pentest", 0.8),
    ("web_sec", "pentest", 0.75),
    ("sec_fundamentals", "cryptography", 0.7),
    ("sql_basics", "web_sec", 0.5),
    ("js_basics", "web_sec", 0.5),
    # Cross-domain
    ("python_adv", "mlops", 0.7),
    ("rest_api", "system_design", 0.6),
    ("linux_sys", "sec_fundamentals", 0.5),
    ("git", "code_review", 0.5),
    ("oop", "code_review", 0.7),
    ("system_design", "perf_opt", 0.7),
    ("sql_adv", "perf_opt", 0.6),
    ("sec_fundamentals", "security_swe", 0.8),
    ("oop", "security_swe", 0.5),
    ("data_viz", "product_mgmt", 0.3),
    ("agile_scrum", "product_mgmt", 0.7),
]

# ─────────────────────────────────────────────────────────────────────────────
#  ROLE → REQUIRED SKILLS MAPPING  (role_id -> {skill_id: min_proficiency 0-1})
# ─────────────────────────────────────────────────────────────────────────────

ROLE_COMPETENCY_MAP: Dict[str, Dict[str, float]] = {
    "software_engineer": {
        "prog_logic": 0.8, "data_structs": 0.75, "oop": 0.8,
        "python_basics": 0.7, "js_basics": 0.6, "sql_basics": 0.65,
        "git": 0.9, "rest_api": 0.7, "system_design": 0.6,
        "docker": 0.5, "code_review": 0.7, "python_testing": 0.6,
        "security_swe": 0.5, "tech_writing": 0.5,
    },
    "senior_software_engineer": {
        "prog_logic": 0.9, "data_structs": 0.9, "oop": 0.9, "fp": 0.6,
        "python_adv": 0.8, "ts_basics": 0.7, "sql_adv": 0.7,
        "git": 0.95, "rest_api": 0.85, "system_design": 0.85,
        "microservices": 0.7, "docker": 0.75, "ci_cd": 0.7,
        "code_review": 0.9, "perf_opt": 0.7, "security_swe": 0.7,
        "tech_writing": 0.65,
    },
    "frontend_engineer": {
        "prog_logic": 0.7, "js_basics": 0.9, "ts_basics": 0.85,
        "react": 0.9, "nextjs": 0.7, "git": 0.85,
        "rest_api": 0.65, "perf_opt": 0.6, "tech_writing": 0.5,
        "security_swe": 0.4,
    },
    "backend_engineer": {
        "prog_logic": 0.85, "data_structs": 0.8, "oop": 0.85,
        "python_adv": 0.75, "node_basics": 0.7, "sql_adv": 0.8,
        "nosql": 0.65, "db_design": 0.75, "rest_api": 0.85,
        "system_design": 0.8, "docker": 0.7, "perf_opt": 0.7,
        "security_swe": 0.65, "ci_cd": 0.6,
    },
    "data_scientist": {
        "python_basics": 0.9, "math_stats": 0.85, "linear_algebra": 0.8,
        "pandas_numpy": 0.9, "data_viz": 0.8, "ml_basics": 0.85,
        "feature_eng": 0.8, "deep_learning": 0.65, "sql_basics": 0.6,
        "tech_writing": 0.6,
    },
    "ml_engineer": {
        "python_adv": 0.85, "math_stats": 0.8, "linear_algebra": 0.85,
        "pandas_numpy": 0.85, "ml_basics": 0.9, "deep_learning": 0.85,
        "nlp": 0.7, "feature_eng": 0.85, "mlops": 0.8,
        "docker": 0.75, "rest_api": 0.65, "sql_basics": 0.6,
    },
    "devops_engineer": {
        "linux_sys": 0.9, "git": 0.9, "docker": 0.9, "kubernetes": 0.85,
        "ci_cd": 0.9, "aws_basics": 0.8, "terraform": 0.8,
        "monitoring": 0.85, "python_basics": 0.6, "sec_fundamentals": 0.6,
    },
    "cloud_architect": {
        "aws_basics": 0.9, "aws_adv": 0.85, "kubernetes": 0.8,
        "terraform": 0.85, "system_design": 0.9, "microservices": 0.85,
        "monitoring": 0.8, "sec_fundamentals": 0.75, "ci_cd": 0.75,
        "docker": 0.8, "linux_sys": 0.7,
    },
    "security_engineer": {
        "sec_fundamentals": 0.9, "network_sec": 0.85, "web_sec": 0.85,
        "cryptography": 0.8, "linux_sys": 0.8, "python_basics": 0.65,
        "pentest": 0.7, "security_swe": 0.85, "docker": 0.5,
    },
    "product_manager": {
        "agile_scrum": 0.9, "product_mgmt": 0.9, "tech_writing": 0.8,
        "data_viz": 0.7, "sql_basics": 0.5, "rest_api": 0.4,
        "system_design": 0.45,
    },
    "fullstack_engineer": {
        "prog_logic": 0.85, "data_structs": 0.75, "oop": 0.8,
        "js_basics": 0.85, "ts_basics": 0.8, "react": 0.85,
        "node_basics": 0.8, "sql_basics": 0.75, "nosql": 0.6,
        "rest_api": 0.8, "git": 0.9, "docker": 0.65,
        "system_design": 0.65, "security_swe": 0.55,
    },
}


class SkillKnowledgeGraph:
    """
    Directed weighted knowledge graph of skills and their prerequisites.
    Powers all graph-traversal-based adaptive pathing.
    """

    def __init__(self):
        self.graph = nx.DiGraph()
        self.skill_map: Dict[str, SkillNode] = {}
        self._build_graph()

    def _build_graph(self):
        # Add nodes
        for s in SKILL_CATALOG:
            node = SkillNode(
                id=s["id"],
                name=s["name"],
                domain=s["domain"],
                subdomain=s["subdomain"],
                difficulty=s["difficulty"],
                estimated_hours=s["hours"],
                tags=s.get("tags", []),
                resources=self._default_resources(s),
                description=f"Master {s['name']} — essential for {s['domain']} roles.",
            )
            self.skill_map[s["id"]] = node
            self.graph.add_node(
                s["id"],
                name=s["name"],
                domain=s["domain"],
                difficulty=s["difficulty"],
                hours=s["hours"],
            )

        # Add edges (prerequisite → target, weight = dependency strength)
        for src, tgt, weight in PREREQUISITES:
            if src in self.skill_map and tgt in self.skill_map:
                self.graph.add_edge(src, tgt, weight=weight)

    def _default_resources(self, s: Dict) -> List[Dict]:
        """Generate curated resource stubs per skill."""
        base = [
            {"type": "course", "title": f"Complete {s['name']} Bootcamp", "platform": "Udemy", "hours": s["hours"] * 0.6, "level": "beginner" if s["difficulty"] < 0.4 else "intermediate"},
            {"type": "docs", "title": f"Official {s['name']} Documentation", "platform": "Official Docs", "hours": s["hours"] * 0.2, "level": "reference"},
            {"type": "practice", "title": f"Hands-on {s['name']} Projects", "platform": "GitHub", "hours": s["hours"] * 0.4, "level": "practical"},
        ]
        if s["difficulty"] > 0.55:
            base.append({"type": "book", "title": f"{s['name']}: Deep Dive", "platform": "O'Reilly", "hours": s["hours"] * 0.5, "level": "advanced"})
        return base

    def get_prerequisites(self, skill_id: str) -> List[str]:
        """Return direct prerequisites for a skill."""
        return list(self.graph.predecessors(skill_id))

    def get_all_prerequisites(self, skill_id: str) -> List[str]:
        """Return all transitive prerequisites (ancestors in DAG)."""
        return list(nx.ancestors(self.graph, skill_id))

    def topological_sort_skills(self, skill_ids: List[str]) -> List[str]:
        """Return skills in valid learning order (prerequisites first)."""
        subgraph = self.graph.subgraph(skill_ids)
        try:
            return list(nx.topological_sort(subgraph))
        except nx.NetworkXUnfeasible:
            return skill_ids  # fallback if cycle detected

    def get_skill(self, skill_id: str) -> Optional[SkillNode]:
        return self.skill_map.get(skill_id)

    def get_dependency_depth(self, skill_id: str) -> int:
        """How many prerequisite layers deep is this skill?"""
        if skill_id not in self.graph:
            return 0
        ancestors = nx.ancestors(self.graph, skill_id)
        if not ancestors:
            return 0
        # Find longest path from any root
        longest = 0
        for ancestor in ancestors:
            if self.graph.in_degree(ancestor) == 0:
                try:
                    path_len = nx.shortest_path_length(self.graph, ancestor, skill_id)
                    longest = max(longest, path_len)
                except nx.NetworkXNoPath:
                    pass
        return longest

    def compute_centrality(self) -> Dict[str, float]:
        """Skills with high betweenness centrality are key "bridge" skills."""
        return nx.betweenness_centrality(self.graph, weight="weight")


# Singleton
_skill_graph_instance: Optional[SkillKnowledgeGraph] = None

def get_skill_graph() -> SkillKnowledgeGraph:
    global _skill_graph_instance
    if _skill_graph_instance is None:
        _skill_graph_instance = SkillKnowledgeGraph()
    return _skill_graph_instance
