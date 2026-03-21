import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Loader2,
  Brain,
  Sparkles,
} from "lucide-react";
import type {
  AnalysisResponse,
  DiagnosticQuestion,
  RoleOption,
} from "../../types";
import {
  getDiagnosticQuestions,
  analyzeDiagnostic,
  getRoles,
} from "../../services/api";
import { MOCK_ANALYSIS } from "../../services/mockData";

interface Props {
  onDiagnosticComplete: (result: AnalysisResponse) => void;
  onBack: () => void;
}

const ROLES_FALLBACK: RoleOption[] = [
  { id: "software_engineer", name: "Software Engineer" },
  { id: "senior_software_engineer", name: "Senior Software Engineer" },
  { id: "frontend_engineer", name: "Frontend Engineer" },
  { id: "backend_engineer", name: "Backend Engineer" },
  { id: "fullstack_engineer", name: "Full-Stack Engineer" },
  { id: "data_scientist", name: "Data Scientist" },
  { id: "ml_engineer", name: "ML Engineer" },
  { id: "devops_engineer", name: "DevOps Engineer" },
  { id: "cloud_architect", name: "Cloud Architect" },
  { id: "security_engineer", name: "Security Engineer" },
  { id: "product_manager", name: "Product Manager" },
];

const LEVEL_LABELS = [
  {
    value: 0,
    label: "No experience",
    color: "border-slate-600 text-slate-400",
    active: "bg-slate-600 border-slate-500 text-white",
  },
  {
    value: 1,
    label: "Basic familiarity",
    color: "border-rose-500/40 text-rose-400",
    active: "bg-rose-500/20 border-rose-500 text-rose-300",
  },
  {
    value: 2,
    label: "Can use independently",
    color: "border-amber-500/40 text-amber-400",
    active: "bg-amber-500/20 border-amber-500 text-amber-300",
  },
  {
    value: 3,
    label: "Advanced / production use",
    color: "border-signal/40 text-signal",
    active: "bg-signal/15 border-signal text-signal",
  },
  {
    value: 4,
    label: "Expert — can teach others",
    color: "border-violet-400/40 text-violet-300",
    active: "bg-violet-500/15 border-violet-400 text-violet-200",
  },
];

type PagePhase = "role-select" | "quiz" | "submitting";

export default function DiagnosticPage({
  onDiagnosticComplete,
  onBack,
}: Props) {
  const [roles, setRoles] = useState<RoleOption[]>(ROLES_FALLBACK);
  const [targetRole, setTargetRole] = useState("backend_engineer");
  const [questions, setQuestions] = useState<DiagnosticQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [pagePhase, setPagePhase] = useState<PagePhase>("role-select");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    getRoles()
      .then(setRoles)
      .catch(() => {});
  }, []);

  const handleStartQuiz = async () => {
    setLoading(true);
    try {
      const qs = await getDiagnosticQuestions(targetRole);
      setQuestions(qs);
      const initial: Record<string, number> = {};
      qs.forEach((q) => {
        initial[q.skill_id] = 0;
      });
      setAnswers(initial);
      setPagePhase("quiz");
    } catch {
      const fallback: DiagnosticQuestion[] = ROLES_FALLBACK.slice(0, 8).map(
        (r, i) => ({
          skill_id: `skill_${i}`,
          skill_name: r.name,
          domain: "General",
          question: `How would you rate your proficiency in ${r.name}?`,
          options: LEVEL_LABELS.map((l) => ({
            value: l.value,
            label: l.label,
          })),
        }),
      );
      setQuestions(fallback);
      const init: Record<string, number> = {};
      fallback.forEach((q) => {
        init[q.skill_id] = 0;
      });
      setAnswers(init);
      setPagePhase("quiz");
    } finally {
      setLoading(false);
    }
  };

  const setAnswer = (skillId: string, value: number) => {
    setAnswers((prev) => ({ ...prev, [skillId]: value }));
  };

  const handleNext = () => {
    if (currentIdx < questions.length - 1) setCurrentIdx((i) => i + 1);
  };

  const handlePrev = () => {
    if (currentIdx > 0) setCurrentIdx((i) => i - 1);
  };

  const handleSubmit = async () => {
    setPagePhase("submitting");
    try {
      const result = await analyzeDiagnostic(answers, targetRole);
      onDiagnosticComplete(result);
    } catch {
      // Deep clone to avoid mutating original MOCK_ANALYSIS
      const mock: AnalysisResponse = JSON.parse(JSON.stringify(MOCK_ANALYSIS));
      mock.pathway.role =
        roles.find((r) => r.id === targetRole)?.name || targetRole;
      // Remove extraction so DiagnosticResultsPage handles it correctly
      delete mock.extraction;
      onDiagnosticComplete(mock);
    }
  };

  const progress =
    questions.length > 0 ? ((currentIdx + 1) / questions.length) * 100 : 0;
  const answeredCount = Object.values(answers).filter((v) => v >= 0).length;
  const isAllAnswered =
    questions.length > 0 && answeredCount === questions.length;
  const currentQ = questions[currentIdx];

  return (
    <div className="min-h-screen bg-ink-950 relative">
      <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-40" />
      <div className="absolute top-0 right-1/4 w-[400px] h-[300px] bg-violet-500/5 blur-[80px] pointer-events-none" />

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-12">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-400 hover:text-white mb-8 text-sm transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        {/* Role Selection */}
        {pagePhase === "role-select" && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/25 flex items-center justify-center">
                <Brain className="w-5 h-5 text-violet-400" />
              </div>
              <h1 className="font-display text-3xl text-white">
                Skill Diagnostic
              </h1>
            </div>
            <p className="text-slate-400 mb-8 leading-relaxed">
              Answer 8–12 questions about your current skill levels. The engine
              will use your responses as high-confidence BKT inputs to generate
              a precise learning pathway.
            </p>

            <div className="glass-card p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-300 mb-2">
                  Target Role <span className="text-signal">*</span>
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="input-base"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-violet-500/5 border border-violet-500/15 p-4">
                <div className="flex items-start gap-3">
                  <Brain className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
                  <div className="text-xs text-slate-400 leading-relaxed">
                    Diagnostic answers are treated with{" "}
                    <span className="text-violet-300 font-medium">
                      90% BKT confidence
                    </span>{" "}
                    — more accurate than resume parsing. Self-assessed levels
                    directly seed the Bayesian proficiency model with minimal
                    noise correction.
                  </div>
                </div>
              </div>

              <button
                onClick={handleStartQuiz}
                disabled={loading}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading questions…
                  </>
                ) : (
                  <>
                    Start Diagnostic
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        )}

        {/* Quiz */}
        {pagePhase === "quiz" && currentQ && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="mb-8">
              <div className="flex justify-between text-xs text-slate-500 mb-2">
                <span>
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span className="text-signal font-mono">
                  {Math.round(progress)}% complete
                </span>
              </div>
              <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-signal/60 to-signal rounded-full"
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.4 }}
                />
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentIdx}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.25 }}
                className="glass-card p-6 mb-4"
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">
                    {currentQ.domain}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-white mb-6">
                  {currentQ.question}
                </h2>
                <div className="text-sm font-medium text-slate-400 mb-3">
                  {currentQ.skill_name}
                </div>

                <div className="space-y-2.5">
                  {LEVEL_LABELS.map((level) => {
                    const isSelected =
                      answers[currentQ.skill_id] === level.value;
                    return (
                      <button
                        key={level.value}
                        onClick={() =>
                          setAnswer(currentQ.skill_id, level.value)
                        }
                        className={`w-full flex items-center gap-4 p-3.5 rounded-xl border transition-all duration-150 text-left ${
                          isSelected
                            ? level.active + " border"
                            : "border-white/[0.07] hover:border-white/15 hover:bg-white/[0.03]"
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                            isSelected
                              ? "border-current bg-current/20"
                              : "border-white/20"
                          }`}
                        >
                          {isSelected && (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono opacity-60">
                            {level.value}/4
                          </span>
                          <span className="text-sm font-medium">
                            {level.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="flex gap-3">
              <button
                onClick={handlePrev}
                disabled={currentIdx === 0}
                className="btn-ghost flex items-center gap-2 px-5 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>

              {currentIdx < questions.length - 1 ? (
                <button
                  onClick={handleNext}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={!isAllAnswered}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  Generate My Pathway
                </button>
              )}
            </div>

            <div className="flex justify-center gap-1.5 mt-6">
              {questions.map((q, i) => {
                const ans = answers[q.skill_id];
                const hasAnswer = typeof ans === "number" && ans >= 0;
                return (
                  <button
                    key={i}
                    onClick={() => setCurrentIdx(i)}
                    className={`transition-all duration-200 rounded-full ${
                      i === currentIdx
                        ? "w-6 h-2 bg-signal"
                        : hasAnswer
                          ? "w-2 h-2 bg-signal/40"
                          : "w-2 h-2 bg-white/10"
                    }`}
                  />
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Submitting */}
        {pagePhase === "submitting" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20"
          >
            <div className="relative w-16 h-16 mx-auto mb-6">
              <div className="absolute inset-0 rounded-full border-2 border-violet-500/20" />
              <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-violet-400 animate-spin" />
              <div className="absolute inset-3 rounded-full bg-violet-500/10 flex items-center justify-center">
                <Brain className="w-5 h-5 text-violet-400" />
              </div>
            </div>
            <h3 className="text-white font-semibold mb-2">
              Analysing Your Diagnostic
            </h3>
            <p className="text-slate-400 text-sm">
              Running BKT + Dijkstra pathfinding…
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
