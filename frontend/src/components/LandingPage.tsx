import { motion } from "framer-motion";
import {
  ArrowRight,
  Brain,
  GitBranch,
  Zap,
  BarChart3,
  Shield,
  Layers,
} from "lucide-react";

interface Props {
  onGetStarted: () => void;
  onDiagnostic: () => void;
}

const features = [
  {
    icon: Brain,
    color: "text-signal",
    bg: "bg-signal/10",
    title: "Bayesian Knowledge Tracing",
    desc: "BKT algorithm models your true latent proficiency from resume signals, adjusting for guessing and slipping factors.",
  },
  {
    icon: GitBranch,
    color: "text-violet-400",
    bg: "bg-violet-500/10",
    title: "Graph-Based Pathfinding",
    desc: "Dijkstra's algorithm on a 50-node skill knowledge graph finds your minimum-cost learning route respecting prerequisites.",
  },
  {
    icon: Layers,
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    title: "Bloom's Taxonomy Staging",
    desc: "Learning modules are staged into 4 cognitive phases — from foundational recall to expert-level creation.",
  },
  {
    icon: Zap,
    color: "text-rose-400",
    bg: "bg-rose-500/10",
    title: "Adaptive Priority Scoring",
    desc: "Five-factor composite score (gap × role weight × centrality × depth × forgetting curve) dynamically ranks every skill.",
  },
  {
    icon: BarChart3,
    color: "text-sky-400",
    bg: "bg-sky-500/10",
    title: "Intelligent Parsing",
    desc: "Groq LLM + regex taxonomy extracts skills and proficiency from raw PDF resumes and job descriptions.",
  },
  {
    icon: Shield,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    title: "Spaced Repetition",
    desc: "Ebbinghaus forgetting curve schedules review sessions to maximize long-term retention across your roadmap.",
  },
];

const staggerContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function LandingPage({ onGetStarted, onDiagnostic }: Props) {
  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Background grid + glow */}
      <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-100" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-signal/5 blur-[120px] pointer-events-none" />
      <div className="absolute top-2/3 right-1/4 w-[300px] h-[300px] rounded-full bg-violet-500/5 blur-[80px] pointer-events-none" />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-signal/20 border border-signal/30 flex items-center justify-center">
            <span className="text-signal font-mono font-bold text-sm">N</span>
          </div>
          <span className="font-display text-xl text-white">NexStep</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500 font-mono">
            Adaptive Learning Engine v1.0
          </span>
        </div>
      </nav>

      {/* Hero */}
      <motion.section
        className="relative z-10 max-w-5xl mx-auto px-8 pt-20 pb-24 text-center"
        initial="hidden"
        animate="show"
        variants={staggerContainer}
      >
        <motion.div variants={fadeUp} className="mb-6">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-signal/20 bg-signal/5 text-signal text-sm font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse-slow" />
            Powered by BKT + Dijkstra + Bloom's Taxonomy
          </span>
        </motion.div>

        <motion.h1
          variants={fadeUp}
          className="font-display text-6xl md:text-7xl text-white leading-[1.05] mb-6"
        >
          Your skill gap,{" "}
          <span className="italic text-gradient-signal">mapped.</span>
          <br />
          Your path,{" "}
          <span className="italic text-gradient-amber">optimized.</span>
        </motion.h1>

        <motion.p
          variants={fadeUp}
          className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed mb-10"
        >
          Upload your resume and a job description. NexPath's adaptive engine
          parses your competencies, identifies gaps with Bayesian accuracy, and
          generates a personalized learning roadmap using graph-based
          pathfinding algorithms.
        </motion.p>

        <motion.div
          variants={fadeUp}
          className="flex items-center justify-center gap-4 flex-wrap"
        >
          <button
            onClick={onGetStarted}
            className="btn-primary flex items-center gap-2 text-base px-8 py-3.5 signal-glow"
          >
            Upload Resume
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={onDiagnostic}
            className="btn-ghost flex items-center gap-2 text-base"
          >
            Take Skill Diagnostic
          </button>
        </motion.div>

        {/* Stat strip */}
        <motion.div
          variants={fadeUp}
          className="mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto"
        >
          {[
            { value: "50+", label: "Skills Modeled" },
            { value: "11", label: "Role Profiles" },
            { value: "4-Phase", label: "Learning Roadmap" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="text-2xl font-display font-bold text-white">
                {stat.value}
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono uppercase tracking-wider">
                {stat.label}
              </div>
            </div>
          ))}
        </motion.div>
      </motion.section>

      {/* Architecture diagram */}
      <motion.section
        className="relative z-10 max-w-4xl mx-auto px-8 pb-24"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
      ></motion.section>

      {/* Features grid */}
      <motion.section
        id="features"
        className="relative z-10 max-w-6xl mx-auto px-8 pb-32"
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-100px" }}
        variants={staggerContainer}
      >
        <motion.h2
          variants={fadeUp}
          className="text-center font-display text-4xl text-white mb-4"
        >
          Algorithms, not guesswork
        </motion.h2>
        <motion.p
          variants={fadeUp}
          className="text-center text-slate-400 mb-16 max-w-xl mx-auto"
        >
          Every recommendation is computed — not templated. The engine uses
          proven cognitive science and graph theory to build your unique
          pathway.
        </motion.p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <motion.div
              key={f.title}
              variants={fadeUp}
              className="glass-card p-6 hover:border-white/10 transition-all duration-300 hover:-translate-y-0.5"
            >
              <div
                className={`w-10 h-10 rounded-xl ${f.bg} flex items-center justify-center mb-4`}
              >
                <f.icon className={`w-5 h-5 ${f.color}`} />
              </div>
              <h3 className="text-white font-semibold mb-2">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* CTA bottom */}
      <motion.section
        className="relative z-10 text-center pb-24"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
      >
        <button
          onClick={onGetStarted}
          className="btn-primary text-lg px-10 py-4 signal-glow inline-flex items-center gap-3"
        >
          Upload Resume & Get Pathway
          <ArrowRight className="w-5 h-5" />
        </button>
        <div className="mt-4 flex items-center justify-center gap-4">
          <button
            onClick={onDiagnostic}
            className="text-slate-400 hover:text-signal transition-colors text-sm underline underline-offset-2"
          >
            Or take the skill diagnostic quiz →
          </button>
        </div>
        <p className="text-slate-500 text-sm mt-3">
          No account needed · Works with PDF or plain text
        </p>
      </motion.section>
    </div>
  );
}
