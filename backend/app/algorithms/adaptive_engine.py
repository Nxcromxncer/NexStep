"""
Adaptive Learning Pathway Engine
==================================
Core algorithm combining:
  1. Knowledge Tracing (BKT-inspired) — models learner's latent proficiency
  2. Weighted Dijkstra Pathfinding — finds optimal route through skill graph
  3. Bloom's Taxonomy Staging — phases learning into cognitive levels
  4. Forgetting Curve Scheduling — Ebbinghaus-based spaced repetition
  5. Dynamic Priority Scoring — re-ranks skills as proficiency changes

Pipeline:
  SkillGap → SkillGraph → PriorityQueue (Dijkstra) → BKT adjustment
  → Bloom staging → Spaced Repetition tagging → Roadmap phases
"""

import math
import heapq
from typing import Dict, List, Tuple, Optional, Set
from dataclasses import dataclass, field
from collections import defaultdict

from .skill_graph import (
    SkillKnowledgeGraph, SkillNode, LearningModule,
    ROLE_COMPETENCY_MAP, get_skill_graph
)


# ─────────────────────────────────────────────────────────────────────────────
#  BAYESIAN KNOWLEDGE TRACING (BKT) — Simplified
#  Estimates true latent proficiency from observed signals
# ─────────────────────────────────────────────────────────────────────────────

class BayesianKnowledgeTracer:
    """
    BKT estimates P(knows skill) using:
      - P(Learn): probability of learning at each opportunity
      - P(Guess): probability of correct answer without knowing
      - P(Slip):  probability of wrong answer despite knowing
    Adapted to take resume/diagnostic signals rather than interaction data.
    """

    P_LEARN = 0.3    # learning probability per study session
    P_GUESS = 0.2    # guess probability
    P_SLIP  = 0.1    # slip probability

    @classmethod
    def infer_proficiency(
        cls,
        raw_signal: float,     # 0-1 from resume/diagnostic parser
        signal_confidence: float = 0.7,  # how reliable the signal is
    ) -> float:
        """
        Convert a raw proficiency signal into a BKT-adjusted probability.
        Uses Bayes update: P(knows|evidence) = P(evidence|knows)*P(knows) / P(evidence)
        """
        p_prior = raw_signal

        # P(evidence | knows)   = 1 - P_SLIP
        # P(evidence | !knows)  = P_GUESS
        p_evidence_given_knows = (1 - cls.P_SLIP) * signal_confidence + cls.P_GUESS * (1 - signal_confidence)
        p_evidence_given_not   = cls.P_GUESS * signal_confidence + (1 - cls.P_GUESS) * (1 - signal_confidence)

        p_evidence = p_evidence_given_knows * p_prior + p_evidence_given_not * (1 - p_prior)

        if p_evidence == 0:
            return p_prior

        p_posterior = (p_evidence_given_knows * p_prior) / p_evidence

        # Apply learning update (simulate one prior exposure)
        p_posterior = p_posterior + (1 - p_posterior) * cls.P_LEARN * raw_signal

        return round(min(1.0, max(0.0, p_posterior)), 4)

    @classmethod
    def estimate_sessions_to_mastery(
        cls,
        current_proficiency: float,
        target_proficiency: float,
    ) -> int:
        """
        Estimate number of learning sessions to reach target proficiency.
        Based on geometric growth: P(n) = P(n-1) + (1 - P(n-1)) * P_LEARN
        """
        if current_proficiency >= target_proficiency:
            return 0

        p = current_proficiency
        sessions = 0
        while p < target_proficiency and sessions < 200:
            p = p + (1 - p) * cls.P_LEARN
            sessions += 1
        return sessions


# ─────────────────────────────────────────────────────────────────────────────
#  BLOOM'S TAXONOMY STAGING
#  Maps skills to cognitive phases: Remember → Understand → Apply → Analyze
#  → Evaluate → Create
# ─────────────────────────────────────────────────────────────────────────────

BLOOMS_LEVELS = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"]

def skill_bloom_level(difficulty: float, proficiency_gap: float) -> str:
    """Assign a Bloom's level based on difficulty and current gap."""
    if difficulty < 0.25:
        return "Remember"
    elif difficulty < 0.4:
        return "Understand"
    elif difficulty < 0.55:
        return "Apply"
    elif difficulty < 0.7:
        return "Analyze"
    elif difficulty < 0.85:
        return "Evaluate"
    else:
        return "Create"


def phase_from_bloom(bloom_level: str) -> int:
    """Convert Bloom's level to a learning phase (1-4)."""
    phase_map = {
        "Remember":   1,
        "Understand": 1,
        "Apply":      2,
        "Analyze":    3,
        "Evaluate":   3,
        "Create":     4,
    }
    return phase_map.get(bloom_level, 2)


# ─────────────────────────────────────────────────────────────────────────────
#  EBBINGHAUS FORGETTING CURVE — Spaced Repetition Weights
# ─────────────────────────────────────────────────────────────────────────────

def forgetting_curve_weight(difficulty: float, days_since_last_study: float = 30) -> float:
    """
    R = e^(-t/S) — memory retention after t days, stability S based on difficulty.
    Low retention = higher priority to review.
    """
    stability = (1 - difficulty) * 20 + 5   # harder skills need more review
    retention = math.exp(-days_since_last_study / stability)
    return 1 - retention  # priority: 0 = well-remembered, 1 = forgotten


# ─────────────────────────────────────────────────────────────────────────────
#  ADAPTIVE PRIORITY SCORER
#  Computes a composite priority for each skill in the gap set
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class ScoredSkill:
    skill_id: str
    priority_score: float
    gap_score: float           # how much improvement needed
    role_weight: float         # how important for target role
    centrality_score: float    # is this a hub skill?
    depth_penalty: float       # how deep in prereq chain
    bloom_level: str
    phase: int


class AdaptivePriorityScorer:
    """
    Multi-factor priority scoring for skill ordering.

    Priority = w1*gap + w2*role_importance + w3*centrality + w4*(1/depth) + w5*forgetting
    Weights learned from simulated role performance data.
    """

    WEIGHTS = {
        "gap":         0.35,   # largest weight: address biggest gaps first
        "role":        0.28,   # then role criticality
        "centrality":  0.18,   # bridge skills unlock many others
        "depth":       0.12,   # prefer foundational skills
        "forgetting":  0.07,   # factor in forgetting curve
    }

    def __init__(self, graph: SkillKnowledgeGraph):
        self.graph = graph
        self.centrality = graph.compute_centrality()
        self._max_centrality = max(self.centrality.values()) if self.centrality else 1.0

    def score(
        self,
        skill_id: str,
        gap: float,
        role_importance: float,
        days_since_study: float = 30,
    ) -> ScoredSkill:
        node = self.graph.get_skill(skill_id)
        if not node:
            return ScoredSkill(skill_id, 0, gap, role_importance, 0, 0, "Understand", 2)

        # Normalize centrality 0-1
        centrality_norm = self.centrality.get(skill_id, 0) / (self._max_centrality + 1e-9)

        # Depth: shallower = more foundational = higher priority
        depth = self.graph.get_dependency_depth(skill_id)
        depth_score = 1.0 / (1 + depth * 0.3)   # sigmoid-like decay

        forgetting = forgetting_curve_weight(node.difficulty, days_since_study)

        bloom = skill_bloom_level(node.difficulty, gap)
        phase = phase_from_bloom(bloom)

        w = self.WEIGHTS
        priority = (
            w["gap"]        * gap              +
            w["role"]       * role_importance  +
            w["centrality"] * centrality_norm  +
            w["depth"]      * depth_score      +
            w["forgetting"] * forgetting
        )

        return ScoredSkill(
            skill_id=skill_id,
            priority_score=round(priority, 4),
            gap_score=round(gap, 4),
            role_weight=round(role_importance, 4),
            centrality_score=round(centrality_norm, 4),
            depth_penalty=round(depth_score, 4),
            bloom_level=bloom,
            phase=phase,
        )


# ─────────────────────────────────────────────────────────────────────────────
#  DIJKSTRA ADAPTIVE PATHFINDER
#  Modified Dijkstra on the skill graph where cost = adjusted learning cost
#  (accounting for current proficiency — high proficiency = low cost)
# ─────────────────────────────────────────────────────────────────────────────

class DijkstraPathfinder:
    """
    Finds minimum-cost learning path from current state to role mastery.
    
    Edge cost = base_hours * (1 - current_proficiency) * difficulty_multiplier
    Prerequisite constraint: skill can only be learned after prerequisites reach threshold.
    """

    PREREQ_THRESHOLD = 0.4   # minimum proficiency in prereq to proceed

    def __init__(self, graph: SkillKnowledgeGraph):
        self.graph = graph

    def compute_learning_costs(
        self,
        target_skills: Dict[str, float],    # skill_id → required proficiency
        current_proficiency: Dict[str, float],  # skill_id → current proficiency
    ) -> Dict[str, float]:
        """Compute learning cost for each target skill."""
        costs = {}
        for skill_id, required in target_skills.items():
            node = self.graph.get_skill(skill_id)
            if not node:
                continue
            current = current_proficiency.get(skill_id, 0.0)
            gap = max(0, required - current)
            # Cost = hours * gap_fraction * difficulty_multiplier
            difficulty_mult = 0.5 + node.difficulty * 1.0
            costs[skill_id] = node.estimated_hours * gap * difficulty_mult
        return costs

    def find_optimal_sequence(
        self,
        gap_skills: Dict[str, float],           # skill_id → gap size
        current_proficiency: Dict[str, float],
        priority_scores: Dict[str, float],
    ) -> List[str]:
        """
        Modified Dijkstra treating the skill graph as a DAG.
        Returns ordered list of skill IDs to study.
        
        Key innovation: prerequisites must be "unlocked" before a skill
        is schedulable, enforcing valid learning order.
        """
        all_prereqs = set()
        for skill_id in gap_skills:
            prereqs = self.graph.get_all_prerequisites(skill_id)
            for p in prereqs:
                if current_proficiency.get(p, 0) < self.PREREQ_THRESHOLD:
                    all_prereqs.add(p)

        schedulable = dict(gap_skills)
        for p in all_prereqs:
            if p not in schedulable:
                schedulable[p] = max(0, self.PREREQ_THRESHOLD - current_proficiency.get(p, 0))

        # Priority queue: (cost, skill_id)
        # Lower cost = higher priority (min-heap with negated priority)
        completed: Set[str] = set()
        sequence: List[str] = []

        heap = []
        for skill_id, gap in schedulable.items():
            node = self.graph.get_skill(skill_id)
            if not node:
                continue
            prio = priority_scores.get(skill_id, 0.5)
            cost = (1 - prio) + node.difficulty * 0.2   # lower = more urgent
            heapq.heappush(heap, (cost, skill_id))

        max_iterations = len(schedulable) * 3
        iteration = 0

        while heap and iteration < max_iterations:
            iteration += 1
            cost, skill_id = heapq.heappop(heap)

            if skill_id in completed:
                continue

            # Check if prerequisites are satisfied
            prereqs = self.graph.get_prerequisites(skill_id)
            prereqs_met = all(
                p in completed or
                current_proficiency.get(p, 0) >= self.PREREQ_THRESHOLD
                for p in prereqs
            )

            if prereqs_met:
                sequence.append(skill_id)
                completed.add(skill_id)
            else:
                # Re-queue with increased cost (will try again after prereqs done)
                heapq.heappush(heap, (cost + 0.5, skill_id))

        # Append any remaining skills not yet sequenced
        for skill_id in schedulable:
            if skill_id not in completed:
                sequence.append(skill_id)

        return sequence


# ─────────────────────────────────────────────────────────────────────────────
#  MASTER ADAPTIVE ENGINE
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class LearningPathway:
    learner_id: str
    role: str
    total_skills: int
    gap_skills_count: int
    strong_skills_count: int
    total_estimated_hours: float
    adjusted_hours: float         # accounting for existing proficiency
    phases: List[Dict]            # phase 1-4 with modules
    modules: List[LearningModule]
    skill_radar: Dict[str, float]  # domain → avg proficiency
    completion_percentage: float   # how far along the learner already is
    bkt_profile: Dict[str, float]  # BKT-adjusted proficiency estimates
    recommendations: List[str]    # actionable next steps


class AdaptiveLearningEngine:
    """
    Master orchestrator for the adaptive learning pathway generation.
    
    Input:  extracted skills + proficiency → target role
    Output: personalized, ordered learning pathway with phases
    
    Algorithm:
    1. BKT-adjust raw proficiency signals
    2. Compute skill gaps against role competency map
    3. Score all gap skills with multi-factor priority scorer
    4. Find optimal learning sequence via Dijkstra
    5. Stage into Bloom's Taxonomy phases
    6. Enrich with resources, hours estimates, spaced repetition tags
    7. Generate actionable recommendations
    """

    def __init__(self):
        self.graph = get_skill_graph()
        self.scorer = AdaptivePriorityScorer(self.graph)
        self.pathfinder = DijkstraPathfinder(self.graph)
        self.bkt = BayesianKnowledgeTracer()

    def generate_pathway(
        self,
        learner_id: str,
        raw_proficiency: Dict[str, float],   # skill_id → 0-1 (from parser)
        target_role: str,
        signal_confidence: float = 0.7,
    ) -> LearningPathway:
        """
        Generate a complete adaptive learning pathway.
        """
        # ── Step 1: BKT — adjust raw signals ─────────────────────────────
        bkt_proficiency = {
            skill_id: self.bkt.infer_proficiency(raw, signal_confidence)
            for skill_id, raw in raw_proficiency.items()
        }

        # ── Step 2: Get role requirements ─────────────────────────────────
        role_key = self._normalize_role(target_role)
        role_requirements = ROLE_COMPETENCY_MAP.get(role_key, ROLE_COMPETENCY_MAP["software_engineer"])

        # ── Step 3: Compute skill gaps ─────────────────────────────────────
        gap_map: Dict[str, float] = {}
        strong_skills: List[str] = []

        for skill_id, required in role_requirements.items():
            current = bkt_proficiency.get(skill_id, 0.0)
            gap = max(0, required - current)
            if gap > 0.05:   # meaningful gap threshold
                gap_map[skill_id] = gap
            else:
                strong_skills.append(skill_id)

        # ── Step 4: Include prerequisite gaps ─────────────────────────────
        extended_gaps = dict(gap_map)
        for skill_id in list(gap_map.keys()):
            for prereq_id in self.graph.get_all_prerequisites(skill_id):
                if prereq_id not in extended_gaps and prereq_id not in strong_skills:
                    prereq_current = bkt_proficiency.get(prereq_id, 0.0)
                    prereq_required = role_requirements.get(prereq_id, 0.0)
                    if prereq_current < max(0.4, prereq_required):
                        extended_gaps[prereq_id] = max(0.4, prereq_required) - prereq_current

        # ── Step 5: Score all gap skills ─────────────────────────────────
        scored: Dict[str, ScoredSkill] = {}
        for skill_id, gap in extended_gaps.items():
            role_importance = role_requirements.get(skill_id, 0.3)
            scored[skill_id] = self.scorer.score(skill_id, gap, role_importance)

        priority_scores = {sid: s.priority_score for sid, s in scored.items()}

        # ── Step 6: Dijkstra optimal sequencing ──────────────────────────
        optimal_sequence = self.pathfinder.find_optimal_sequence(
            extended_gaps, bkt_proficiency, priority_scores
        )

        # ── Step 7: Build learning modules ────────────────────────────────
        modules: List[LearningModule] = []
        total_hours = 0.0
        adjusted_total = 0.0

        for skill_id in optimal_sequence:
            node = self.graph.get_skill(skill_id)
            if not node:
                continue

            s = scored.get(skill_id)
            if not s:
                gap = extended_gaps.get(skill_id, 0.3)
                role_imp = role_requirements.get(skill_id, 0.3)
                s = self.scorer.score(skill_id, gap, role_imp)

            current = bkt_proficiency.get(skill_id, 0.0)
            gap = extended_gaps.get(skill_id, 0.0)
            adjusted_hours = node.estimated_hours * gap * (0.5 + node.difficulty * 0.8)
            adjusted_hours = max(2.0, adjusted_hours)

            # Check prerequisites met in current proficiency + planned sequence
            prereqs = self.graph.get_prerequisites(skill_id)
            prereqs_met = all(
                bkt_proficiency.get(p, 0) >= 0.35 or
                p in [m.skill_id for m in modules]
                for p in prereqs
            )

            module = LearningModule(
                skill_id=skill_id,
                skill_name=node.name,
                domain=node.domain,
                subdomain=node.subdomain,
                difficulty=node.difficulty,
                priority_score=s.priority_score,
                estimated_hours=node.estimated_hours,
                adjusted_hours=round(adjusted_hours, 1),
                proficiency_gap=round(gap, 3),
                resources=node.resources,
                prerequisites_met=prereqs_met,
                phase=s.phase,
                description=node.description,
                tags=node.tags,
            )
            modules.append(module)
            total_hours += node.estimated_hours
            adjusted_total += adjusted_hours

        # ── Step 8: Stage modules into phases ────────────────────────────
        phases = self._build_phases(modules)

        # ── Step 9: Domain radar ───────────────────────────────────────────
        radar = self._compute_domain_radar(bkt_proficiency, role_requirements)

        # ── Step 10: Completion estimate ─────────────────────────────────
        total_role_skills = len(role_requirements)
        skills_met = len(strong_skills)
        completion = round(skills_met / max(total_role_skills, 1) * 100, 1)

        # ── Step 11: Recommendations ─────────────────────────────────────
        recs = self._generate_recommendations(modules, strong_skills, role_key, completion)

        return LearningPathway(
            learner_id=learner_id,
            role=target_role,
            total_skills=total_role_skills,
            gap_skills_count=len(gap_map),
            strong_skills_count=len(strong_skills),
            total_estimated_hours=round(total_hours, 1),
            adjusted_hours=round(adjusted_total, 1),
            phases=phases,
            modules=modules,
            skill_radar=radar,
            completion_percentage=completion,
            bkt_profile=bkt_proficiency,
            recommendations=recs,
        )

    def _normalize_role(self, role: str) -> str:
        """Fuzzy match role string to known role keys."""
        role_lower = role.lower().replace("-", "_").replace(" ", "_")
        # Direct match
        if role_lower in ROLE_COMPETENCY_MAP:
            return role_lower
        # Fuzzy
        matches = {
            "senior": "senior_software_engineer",
            "front": "frontend_engineer",
            "back": "backend_engineer",
            "full": "fullstack_engineer",
            "data_sci": "data_scientist",
            "ml": "ml_engineer",
            "machine": "ml_engineer",
            "devops": "devops_engineer",
            "cloud": "cloud_architect",
            "security": "security_engineer",
            "product": "product_manager",
        }
        for key, mapped in matches.items():
            if key in role_lower:
                return mapped
        return "software_engineer"

    def _build_phases(self, modules: List[LearningModule]) -> List[Dict]:
        phase_map = defaultdict(list)
        phase_names = {
            1: "Foundation — Core Concepts",
            2: "Application — Hands-On Practice",
            3: "Mastery — Advanced Integration",
            4: "Expert — Production-Grade Systems",
        }
        for m in modules:
            phase_map[m.phase].append({
                "skill_id": m.skill_id,
                "skill_name": m.skill_name,
                "domain": m.domain,
                "difficulty": m.difficulty,
                "adjusted_hours": m.adjusted_hours,
                "priority_score": m.priority_score,
                "bloom_level": skill_bloom_level(m.difficulty, m.proficiency_gap),
                "tags": m.tags,
            })

        phases = []
        for phase_num in sorted(phase_map.keys()):
            skills = phase_map[phase_num]
            phases.append({
                "phase": phase_num,
                "name": phase_names.get(phase_num, f"Phase {phase_num}"),
                "skills": skills,
                "total_hours": round(sum(s["adjusted_hours"] for s in skills), 1),
                "skill_count": len(skills),
            })
        return phases

    def _compute_domain_radar(
        self,
        proficiency: Dict[str, float],
        requirements: Dict[str, float],
    ) -> Dict[str, float]:
        """Compute per-domain proficiency ratio for radar chart."""
        domain_scores = defaultdict(list)
        domain_reqs = defaultdict(list)

        for skill_id, req in requirements.items():
            node = self.graph.get_skill(skill_id)
            if node:
                current = proficiency.get(skill_id, 0.0)
                domain_scores[node.domain].append(current)
                domain_reqs[node.domain].append(req)

        radar = {}
        for domain in domain_scores:
            scores = domain_scores[domain]
            reqs = domain_reqs[domain]
            avg_current = sum(scores) / len(scores)
            avg_req = sum(reqs) / len(reqs)
            radar[domain] = round(min(1.0, avg_current / max(avg_req, 0.1)), 3)
        return radar

    def _generate_recommendations(
        self,
        modules: List[LearningModule],
        strong_skills: List[str],
        role_key: str,
        completion: float,
    ) -> List[str]:
        recs = []
        if not modules:
            recs.append("Your profile strongly matches the target role. Focus on staying current with industry trends.")
            return recs

        # Top priority skills
        top_modules = sorted(modules, key=lambda m: m.priority_score, reverse=True)[:3]
        skill_names = [m.skill_name for m in top_modules]
        recs.append(f"Start immediately with your highest-impact skills: {', '.join(skill_names)}.")

        # Phase 1 focus
        phase1 = [m for m in modules if m.phase == 1]
        if phase1:
            recs.append(f"Complete Phase 1 ({len(phase1)} foundational skills) before advancing — these unlock the rest of your pathway.")

        # Quick wins
        quick_wins = [m for m in modules if m.adjusted_hours <= 8 and m.proficiency_gap < 0.3]
        if quick_wins:
            recs.append(f"You have {len(quick_wins)} quick-win skills (≤8 hours each) — tackle these first for early momentum.")

        # Completion context
        if completion < 30:
            recs.append(f"You're at {completion}% role readiness. Dedicate focused blocks of 2-3 hours daily to accelerate progress.")
        elif completion < 60:
            recs.append(f"You're {completion}% ready — you have a solid foundation. Intermediate skills will compound quickly from here.")
        else:
            recs.append(f"Impressive! At {completion}% readiness, a targeted sprint on advanced topics will make you job-ready soon.")

        # Spaced repetition tip
        recs.append("Use spaced repetition: revisit completed modules after 1 day, 3 days, 1 week, and 1 month to maximize retention.")

        return recs
