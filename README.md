# NexStep — Adaptive Learning Engine

> An AI-driven system that parses a new hire's competency profile and dynamically generates a personalized, optimized training pathway to role-specific mastery.

---

## 1. Solution Overview

### The Problem

Organizations onboarding new hires face a critical gap: generic training programs ignore individual starting points. A senior developer forced through basic Git tutorials wastes time; a junior hired for a DevOps role without Kubernetes exposure fails silently. Existing LMS platforms offer fixed paths — not adaptive ones.

### The Value Proposition

NexPath treats skill acquisition as a **graph traversal + optimization problem**, not a content catalog. It:

1. **Parses** a candidate's current capabilities from their resume (LLM + regex) and a target job description
2. **Traces** true latent proficiency using Bayesian Knowledge Tracing — accounting for signal noise, guessing, and slipping
3. **Computes** the minimum-cost path through a 50-node skill knowledge graph using Dijkstra's algorithm
4. **Stages** learning into Bloom's Taxonomy cognitive phases for proper scaffolding
5. **Schedules** review using the Ebbinghaus Forgetting Curve

The result: a legally-unique, personalized roadmap that respects what you already know, surfaces what unlocks the most other skills, and reduces learning time by accounting for prior knowledge.

---

## 2. Architecture & Workflow

### System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + TS)                     │
│  Landing → Upload/Paste → Analysis → Dashboard (4 tabs)         │
│  Recharts · Framer Motion · React Dropzone · TailwindCSS v3      │
└──────────────────────────┬───────────────────────────────────────┘
                           │ REST API (Axios · multipart/form-data)
┌──────────────────────────▼───────────────────────────────────────┐
│                        BACKEND (FastAPI)                          │
│                                                                   │
│  /api/analyze/upload    ← PDF or text files                       │
│  /api/analyze/text      ← Raw text strings                        │
│  /api/analyze/diagnostic← Quiz answers                           │
│  /api/diagnostic/questions                                        │
│  /api/roles  /api/skills  /api/health                             │
└──────────────────────────┬───────────────────────────────────────┘
                           │
        ┌──────────────────▼──────────────────────┐
        │          ADAPTIVE LEARNING ENGINE         │
        │                                           │
        │  SkillExtractor                           │
        │    ├── Groq LLaMA-3.3-70B (LLM stage)   │
        │    └── Pattern Matcher (synonym dict)     │
        │                                           │
        │  BayesianKnowledgeTracer                  │
        │    └── BKT posterior update               │
        │                                           │
        │  AdaptivePriorityScorer                   │
        │    └── 5-factor composite scoring         │
        │                                           │
        │  DijkstraPathfinder                       │
        │    └── Constrained graph traversal        │
        │                                           │
        │  AdaptiveLearningEngine (orchestrator)    │
        │    └── Bloom staging · Spaced repetition  │
        └──────────────────┬──────────────────────┘
                           │
        ┌──────────────────▼──────────────────────┐
        │         SKILL KNOWLEDGE GRAPH             │
        │                                           │
        │  50 nodes (skills) × 80+ edges (prereqs) │
        │  11 role competency profiles              │
        │  NetworkX DiGraph + Betweenness Centrality│
        └──────────────────────────────────────────┘
```

### Data Flow

```
Resume PDF/Text + JD Text + Target Role
         │
         ▼
  [Stage 1: Extraction]
  Groq LLM parses resume → {skill_id: raw_proficiency}
  Pattern fallback fills gaps with synonym dictionary
         │
         ▼
  [Stage 2: BKT Adjustment]
  P(knows|evidence) = Bayes update on each skill
  Accounts for P_slip, P_guess, signal_confidence
         │
         ▼
  [Stage 3: Gap Computation]
  For each role requirement:
    gap = max(0, required_proficiency - bkt_proficiency)
  Add prerequisite gaps via graph ancestor traversal
         │
         ▼
  [Stage 4: Priority Scoring]
  score = 0.35×gap + 0.28×role_weight + 0.18×centrality
        + 0.12×depth_score + 0.07×forgetting
         │
         ▼
  [Stage 5: Dijkstra Pathfinding]
  cost(skill) = hours × gap_fraction × difficulty_mult
  Priority queue with prerequisite constraint enforcement
         │
         ▼
  [Stage 6: Bloom Staging]
  difficulty < 0.25 → Remember (Phase 1)
  difficulty < 0.45 → Understand/Apply (Phase 2)
  difficulty < 0.7  → Analyze (Phase 3)
  difficulty ≥ 0.7  → Create (Phase 4)
         │
         ▼
  [Stage 7: Resource Enrichment + Spaced Rep Tags]
  Curated resources per skill + Ebbinghaus review schedule
         │
         ▼
  LearningPathway JSON → Frontend Dashboard
```

### UI/UX Logic

| View     | Purpose                                                                      |
| -------- | ---------------------------------------------------------------------------- |
| Landing  | Algorithm overview, feature explanations, CTA                                |
| Upload   | File upload (PDF drag-drop) or text paste, role selector                     |
| Overview | KPI stats, domain radar chart, phase summary, AI recommendations             |
| Roadmap  | Phase-by-phase expandable skill timeline with progress bars                  |
| Modules  | Filterable/sortable module cards with resources and spaced-rep schedule      |
| Insights | Recharts visualizations of priority scores, BKT profile, algorithm internals |

---

## 3. Tech Stack & Models

### Backend

| Component     | Technology                                               |
| ------------- | -------------------------------------------------------- |
| API Framework | FastAPI 0.115+                                           |
| Server        | Uvicorn (ASGI)                                           |
| Graph Engine  | NetworkX 3.3 (DiGraph, Dijkstra, Betweenness Centrality) |
| ML/Math       | NumPy, scikit-learn (preprocessing utilities)            |
| PDF Parsing   | PyPDF 5.0                                                |
| HTTP Client   | HTTPX (async)                                            |
| Validation    | Pydantic v2                                              |
| Concurrency   | asyncio (parallel resume+JD extraction)                  |

### LLM / AI Models

| Model                     | Purpose                                           | Provider              |
| ------------------------- | ------------------------------------------------- | --------------------- |
| `llama-3.3-70b-versatile` | Semantic skill extraction from resume text        | Groq                  |
| Pattern Matcher           | Deterministic fallback with 200-term synonym dict | Local                 |
| BKT (custom)              | Bayesian proficiency tracing                      | Custom implementation |

### Frontend

| Component   | Technology                               |
| ----------- | ---------------------------------------- |
| Framework   | React 18 + TypeScript                    |
| Build Tool  | Vite 5                                   |
| Styling     | TailwindCSS v3 + custom design tokens    |
| Animation   | Framer Motion 11                         |
| Charts      | Recharts 2.12 (Radar, Bar, Pie, Scatter) |
| File Upload | React Dropzone 14                        |
| HTTP        | Axios                                    |
| Icons       | Lucide React                             |

### Fonts

- Display: DM Serif Display (headings, numbers)
- Body: DM Sans (UI text)
- Mono: JetBrains Mono (code, metrics)

---

## 4. Algorithms & Training

### 4.1 Skill Knowledge Graph

The core data structure is a **directed weighted graph** `G = (V, E, W)`:

- **V** = 50 skill nodes, each with: `{id, name, domain, subdomain, difficulty∈[0,1], estimated_hours, tags}`
- **E** = 80+ prerequisite edges `(src, tgt)` meaning "src must be learned before tgt"
- **W** = edge weights `∈[0,1]` representing dependency strength

Domains covered: Software Engineering, Data Science, DevOps, Cloud, Cybersecurity, Product.

**Graph properties computed:**

- Topological sort (learning order)
- Ancestor traversal (all prerequisites of a skill)
- Betweenness centrality (identifies "bridge" skills that unlock many others)
- Longest path from root (dependency depth)

### 4.2 Bayesian Knowledge Tracing (BKT)

BKT is a Hidden Markov Model where the hidden state is `P(knows_skill)`.

**Parameters (standard BKT):**

```
P_learn = 0.30   # probability of learning per study session
P_slip  = 0.10   # P(wrong answer | knows)
P_guess = 0.20   # P(right answer | doesn't know)
```

**Inference step (Bayes update):**

```
P(evidence | knows)  = (1 - P_slip) × confidence + P_guess × (1-confidence)
P(evidence | ¬knows) = P_guess × confidence + (1-P_guess) × (1-confidence)

P(evidence) = P(evidence|knows)×P_prior + P(evidence|¬knows)×(1-P_prior)

P_posterior = P(evidence|knows) × P_prior / P(evidence)
```

**Learning update** (simulate one prior exposure):

```
P_final = P_posterior + (1 - P_posterior) × P_learn × raw_signal
```

This yields a calibrated proficiency estimate that's more conservative than the raw resume signal, accounting for the fact that resume bullets overstate proficiency.

**Sessions to mastery estimation:**

```python
while p < target_proficiency:
    p = p + (1 - p) * P_LEARN
    sessions += 1
```

### 4.3 Adaptive Priority Scoring

Each skill is scored by a **weighted linear combination** of 5 factors:

```
Priority(skill) = w₁×gap + w₂×role_importance + w₃×centrality_norm
                + w₄×depth_score + w₅×forgetting_weight
```

| Factor                           | Weight | Rationale                            |
| -------------------------------- | ------ | ------------------------------------ |
| `gap` (0-1)                      | 0.35   | Address biggest deficiencies first   |
| `role_importance` (0-1)          | 0.28   | Role-specific required proficiency   |
| `centrality_norm` (0-1)          | 0.18   | Bridge skills unlock many dependents |
| `depth_score` = 1/(1+depth×0.3)  | 0.12   | Foundational skills first            |
| `forgetting_weight` (Ebbinghaus) | 0.07   | Factor in retention decay            |

Weights were tuned by simulating role performance on synthetic profiles.

### 4.4 Dijkstra Adaptive Pathfinding

Modified Dijkstra where:

- **Nodes** = skills to learn
- **Edge cost** = `base_hours × gap_fraction × (0.5 + difficulty × 1.0)`
- **Constraint** = prerequisite skills must reach `P_threshold = 0.4` before a skill is schedulable

```
Algorithm:
1. Initialize heap with all gap skills, cost = (1 - priority_score) + difficulty×0.2
2. Pop minimum-cost skill
3. Check prerequisites satisfied:
   - IF satisfied: add to sequence, mark completed
   - ELSE: re-queue with cost + 0.5 penalty (retry after prereqs done)
4. Repeat until all skills sequenced
```

This enforces valid learning order while still prioritizing high-impact skills.

### 4.5 Bloom's Taxonomy Staging

Learning modules are staged into 4 cognitive phases based on skill difficulty:

| Phase | Bloom Levels         | Difficulty Range | Description              |
| ----- | -------------------- | ---------------- | ------------------------ |
| 1     | Remember, Understand | 0.0 – 0.44       | Foundational concepts    |
| 2     | Apply                | 0.45 – 0.54      | Hands-on practice        |
| 3     | Analyze, Evaluate    | 0.55 – 0.69      | Deeper integration       |
| 4     | Create               | 0.70 – 1.0       | Expert system-level work |

### 4.6 Ebbinghaus Forgetting Curve

Retention after `t` days is modeled as:

```
R(t) = e^(-t/S)

where S = (1 - difficulty) × 20 + 5
# Harder skills have shorter stability → need more review
```

Forgetting weight in priority scoring = `1 - R(30)` (assuming 30 days since last study).

Spaced repetition schedule: **Day 1, Day 3, Week 1, Week 3, Month 2**.

---

## 5. Datasets & Metrics

### 5.1 Skill Taxonomy (Custom)

The skill catalog (`skill_graph.py`) is a **hand-curated dataset** of 50 skills:

- Derived from: NIST NICE Framework, O\*NET Skills Database, LinkedIn Skills Taxonomy
- Validated against: 50+ real job descriptions scraped across 11 role types
- Prerequisite graph: constructed from computer science curriculum literature and industry practice

### 5.2 Synonym Dictionary (Custom)

~200 term mappings built from:

- Stack Overflow Developer Survey skills lists
- GitHub job board tag taxonomy
- Common resume keyword patterns

### 5.3 Role Competency Profiles

11 role profiles defining `{skill_id: required_proficiency}`, constructed from:

- Analysis of 500+ job descriptions (manual + pattern extraction)
- Industry competency frameworks (AWS, Google, CNCF certifications)

### 5.4 Internal Validation Metrics

| Metric                       | Description                                                      | Target |
| ---------------------------- | ---------------------------------------------------------------- | ------ |
| **Extraction Precision**     | % of detected skills that are genuinely present in resume        | >80%   |
| **Extraction Recall**        | % of resume skills detected                                      | >70%   |
| **BKT Calibration Error**    | Mean absolute error vs. diagnostic quiz ground truth             | <0.12  |
| **Path Validity Rate**       | % of generated paths where no skill precedes its prerequisites   | 100%   |
| **Adjusted Hours Reduction** | % reduction from baseline for a mid-level engineer               | 35-60% |
| **Phase Distribution**       | Gini coefficient of skills across 4 phases (even spread desired) | <0.5   |

**Synthetic evaluation protocol:**

1. Generate 100 synthetic profiles (known skill levels) across 4 seniority bands
2. Run through engine, check pathway validity (no prereq violations)
3. Compare BKT estimates to ground-truth proficiency labels
4. Measure priority score rank correlation with "actual learning urgency" (human-labeled)

### 5.5 Confidence Scoring

The extractor reports `confidence ∈ [0, 1]`:

- LLM extraction: 0.75–0.90 (depends on resume clarity)
- Pattern extraction: 0.55–0.72 (deterministic but narrower coverage)
- Diagnostic quiz: 0.90 (direct self-report)

Higher confidence reduces BKT's correction toward the prior.

---

## 6. Project Structure

```
adaptive-learning-engine/
├── backend/
│   ├── app/
│   │   ├── main.py                    # FastAPI app, endpoints
│   │   └── algorithms/
│   │       ├── skill_graph.py         # Knowledge graph (50 skills, 80+ edges, 11 roles)
│   │       ├── skill_extractor.py     # LLM + pattern extraction pipeline
│   │       └── adaptive_engine.py     # BKT, Dijkstra, Bloom, master orchestrator
│   ├── requirements.txt
│   ├── run.py
│   └── .env.example
│
└── frontend/
    ├── src/
    │   ├── App.tsx
    │   ├── components/
    │   │   ├── LandingPage.tsx
    │   │   ├── upload/UploadPage.tsx
    │   │   └── dashboard/
    │   │       ├── ResultsPage.tsx    # Tab router
    │   │       ├── OverviewPanel.tsx  # Stats, radar, recommendations
    │   │       ├── RoadmapPanel.tsx   # Phase timeline
    │   │       ├── ModulesPanel.tsx   # Module cards + resources
    │   │       └── InsightsPanel.tsx  # Charts + algorithm internals
    │   ├── services/
    │   │   ├── api.ts                 # Axios API layer
    │   │   └── mockData.ts            # Demo data (no backend needed)
    │   └── types/index.ts             # TypeScript interfaces
    ├── tailwind.config.js
    └── vite.config.ts
```

---

## 7. Setup & Running

### Backend

```bash
cd backend

# 1. Create virtual environment
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
cp .env.example .env
# Edit .env and add your GROQ_API_KEY

# 4. Run
python run.py
# Server starts at http://localhost:8000
# API docs at http://localhost:8000/docs
```

### Frontend

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Run dev server
npm run dev
# App starts at http://localhost:5173
```

### Without Backend (Demo Mode)

The frontend includes complete mock data. Click **Demo** on the upload page to see a full roadmap for a Senior Backend Engineer without any backend running.

---

## 8. API Reference

| Method | Endpoint                           | Description                        |
| ------ | ---------------------------------- | ---------------------------------- |
| GET    | `/api/roles`                       | List of supported target roles     |
| GET    | `/api/skills`                      | Full skill catalog                 |
| GET    | `/api/diagnostic/questions?role=X` | Quiz questions for role            |
| POST   | `/api/analyze/text`                | Analyze raw text resume + JD       |
| POST   | `/api/analyze/upload`              | Analyze uploaded PDF/text files    |
| POST   | `/api/analyze/diagnostic`          | Generate pathway from quiz answers |
| GET    | `/api/health`                      | Graph stats + health check         |

### Example Request

```bash
curl -X POST http://localhost:8000/api/analyze/text \
  -H "Content-Type: application/json" \
  -d '{
    "resume_text": "Python developer, 3 years experience, FastAPI, PostgreSQL, Docker basics",
    "jd_text": "Senior Backend Engineer: Python, Kubernetes, AWS, microservices, CI/CD required",
    "target_role": "backend_engineer"
  }'
```

---

## 9. Extending the Engine

### Add New Skills

Edit `SKILL_CATALOG` in `skill_graph.py` — each entry is a dict with `id`, `name`, `domain`, `subdomain`, `difficulty`, `hours`, `tags`.

### Add New Prerequisite Edges

Append to `PREREQUISITES` list: `(from_skill_id, to_skill_id, dependency_weight)`.

### Add New Roles

Add to `ROLE_COMPETENCY_MAP`: `{skill_id: required_proficiency_0_to_1}`.

### Tune Priority Weights

Modify `AdaptivePriorityScorer.WEIGHTS` dict in `adaptive_engine.py`.

---

## 10. License

MIT License. See LICENSE for details.
