import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
} from "recharts";
import { Brain, GitBranch, Layers, Activity } from "lucide-react";
import type { LearningPathway } from "../../types";
import { PHASE_COLORS } from "../../types";

interface Props {
  pathway: LearningPathway;
}

const COLORS = [
  "#6ee7b7",
  "#a78bfa",
  "#fbbf24",
  "#38bdf8",
  "#fb7185",
  "#f97316",
];

const tooltipStyle = {
  contentStyle: {
    background: "#161820",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: 8,
    fontSize: 12,
    color: "#e2e8f0",
  },
};

const phaseColors = ["#6ee7b7", "#fbbf24", "#a78bfa", "#fb7185"];

export default function DiagnosticInsightsPanel({ pathway }: Props) {
  const priorityData = [...pathway.modules]
    .sort((a, b) => b.priority_score - a.priority_score)
    .slice(0, 8)
    .map((m) => ({
      name:
        m.skill_name.length > 16
          ? m.skill_name.slice(0, 14) + "…"
          : m.skill_name,
      priority: Math.round(m.priority_score * 100),
      phase: m.phase,
    }));

  const domainCounts: Record<string, number> = {};
  pathway.modules.forEach((m) => {
    domainCounts[m.domain] = (domainCounts[m.domain] || 0) + 1;
  });
  const pieData = Object.entries(domainCounts).map(([name, value]) => ({
    name,
    value,
  }));

  const phaseHoursData = pathway.phases.map((p) => ({
    name: `Phase ${p.phase}`,
    hours: p.total_hours,
  }));

  return (
    <div className="space-y-6">
      {/* Algo stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "BKT Confidence",
            val: "90%",
            sub: "diagnostic input",
            i: "🧠",
            bg: "rgba(110,231,183,.12)",
            col: "#6ee7b7",
          },
          {
            label: "Graph Nodes",
            val: "50+",
            sub: "skills modeled",
            i: "🔗",
            bg: "rgba(167,139,250,.12)",
            col: "#a78bfa",
          },
          {
            label: "Graph Edges",
            val: "80+",
            sub: "prerequisites",
            i: "⚡",
            bg: "rgba(251,191,36,.12)",
            col: "#fbbf24",
          },
          {
            label: "Bloom Phases",
            val: "4",
            sub: "cognitive levels",
            i: "📚",
            bg: "rgba(56,189,248,.12)",
            col: "#38bdf8",
          },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="glass-card p-5"
          >
            <div className="text-2xl mb-2">{s.i}</div>
            <div
              className="text-xl font-display font-bold"
              style={{ color: s.col }}
            >
              {s.val}
            </div>
            <div className="text-sm text-slate-300">{s.label}</div>
            <div className="text-xs text-slate-500">{s.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Priority + phase hours */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-6"
        >
          <h3 className="text-sm font-semibold text-slate-300 mb-1">
            Adaptive Priority Scores
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Top 8 skills by composite score
          </p>
          <div style={{ height: 220, position: "relative" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={priorityData}
                layout="vertical"
                margin={{ left: 0, right: 20 }}
              >
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: "#94a3b8", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  width={120}
                />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v: number) => [`${v}/100`, "Priority"]}
                />
                <Bar dataKey="priority" radius={[0, 4, 4, 0]}>
                  {priorityData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={phaseColors[entry.phase - 1] || "#6ee7b7"}
                      fillOpacity={0.8}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <h3 className="text-sm font-semibold text-slate-300 mb-1">
            Hours by Phase
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Personalized learning time per stage
          </p>
          <div style={{ height: 220, position: "relative" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={phaseHoursData}>
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748b", fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  {...tooltipStyle}
                  formatter={(v: number) => [`${v}h`, "Hours"]}
                />
                <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
                  {phaseHoursData.map((_, i) => (
                    <Cell key={i} fill={phaseColors[i]} fillOpacity={0.7} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>
      </div>

      {/* Domain distribution */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="glass-card p-6"
      >
        <h3 className="text-sm font-semibold text-slate-300 mb-1">
          Skills by Domain
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Distribution of gap skills across domains
        </p>
        <div style={{ height: 200, position: "relative" }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
              >
                {pieData.map((_, i) => (
                  <Cell
                    key={i}
                    fill={COLORS[i % COLORS.length]}
                    fillOpacity={0.8}
                  />
                ))}
              </Pie>
              <Tooltip
                {...tooltipStyle}
                formatter={(v: number) => [`${v} skill(s)`, ""]}
              />
              <Legend
                formatter={(value) => (
                  <span style={{ color: "#94a3b8", fontSize: 11 }}>
                    {value}
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Algorithm explanation */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="glass-card p-6"
      >
        <h3 className="text-sm font-semibold text-slate-300 mb-4">
          How Your Pathway Was Built
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-400 leading-relaxed">
          {[
            {
              title: "1. Diagnostic Input",
              col: "#6ee7b7",
              body: "Your self-assessed 0–4 scores were converted to 0–1 proficiency values and fed directly into the BKT model with 90% signal confidence — the highest possible input quality.",
            },
            {
              title: "2. BKT Adjustment",
              col: "#a78bfa",
              body: "Bayesian Knowledge Tracing updated each skill's posterior probability P(knows|evidence) using P_learn=0.30, P_slip=0.10, P_guess=0.20.",
            },
            {
              title: "3. Priority Scoring",
              col: "#fbbf24",
              body: "Each gap skill scored by: gap×0.35 + role_weight×0.28 + centrality×0.18 + depth×0.12 + forgetting×0.07. Bridge skills score higher.",
            },
            {
              title: "4. Dijkstra Pathing",
              col: "#38bdf8",
              body: "Modified Dijkstra finds minimum-cost learning path through the 50-node skill graph, enforcing prerequisite constraints (threshold 0.4 proficiency).",
            },
          ].map((a) => (
            <div key={a.title} className="space-y-1">
              <div className="font-semibold" style={{ color: a.col }}>
                {a.title}
              </div>
              <p>{a.body}</p>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
