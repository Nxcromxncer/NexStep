import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
  Legend,
} from "recharts";
import { Brain, GitBranch, Layers, Activity } from "lucide-react";
import type { LearningPathway, ExtractionSummary } from "../../types";
import { DOMAIN_COLORS as _DOMAIN_COLORS } from "../../types";

interface Props {
  pathway: LearningPathway;
  extraction: { resume: ExtractionSummary; jd: ExtractionSummary };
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
    background: "#1e2130",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: 8,
    fontSize: 12,
    color: "#e2e8f0",
  },
  labelStyle: {
    color: "#e2e8f0",
    fontWeight: 500,
    marginBottom: 4,
  },
  itemStyle: {
    color: "#94a3b8",
  },
  cursor: {
    fill: "rgba(255,255,255,0.05)",
  },
};

export default function InsightsPanel({ pathway, extraction }: Props) {
  // Priority distribution bar chart
  const priorityData = [...pathway.modules]
    .sort((a, b) => b.priority_score - a.priority_score)
    .slice(0, 10)
    .map((m) => ({
      name:
        m.skill_name.length > 18
          ? m.skill_name.slice(0, 16) + "…"
          : m.skill_name,
      priority: Math.round(m.priority_score * 100),
      gap: Math.round(m.proficiency_gap * 100),
      hours: m.adjusted_hours,
      phase: m.phase,
    }));

  // BKT proficiency scatter
  const bktData = Object.entries(pathway.bkt_profile).map(([skillId, prof]) => {
    const mod = pathway.modules.find((m) => m.skill_id === skillId);
    return {
      name: skillId.replace(/_/g, " "),
      proficiency: Math.round(prof * 100),
      difficulty: mod ? Math.round(mod.difficulty * 100) : 50,
      phase: mod?.phase || 1,
    };
  });

  // Domain distribution pie
  const domainCounts: Record<string, number> = {};
  pathway.modules.forEach((m) => {
    domainCounts[m.domain] = (domainCounts[m.domain] || 0) + 1;
  });
  const pieData = Object.entries(domainCounts).map(([name, value]) => ({
    name,
    value,
  }));

  // Hours by phase bar
  const phaseHoursData = pathway.phases.map((p) => ({
    name: `P${p.phase}`,
    label: p.name.split(" — ")[1] || p.name,
    hours: p.total_hours,
    skills: p.skill_count,
  }));

  const phaseColors = ["#6ee7b7", "#fbbf24", "#a78bfa", "#fb7185"];

  return (
    <div className="space-y-6">
      {/* Algorithm stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "BKT P(learn)",
            value: "30%",
            sub: "per session",
            icon: Brain,
            color: "text-signal",
            bg: "bg-signal/10",
          },
          {
            label: "Graph Nodes",
            value: "50+",
            sub: "skills modeled",
            icon: GitBranch,
            color: "text-violet-400",
            bg: "bg-violet-500/10",
          },
          {
            label: "Graph Edges",
            value: "80+",
            sub: "prerequisites",
            icon: Activity,
            color: "text-amber-400",
            bg: "bg-amber-500/10",
          },
          {
            label: "Bloom's Phases",
            value: "4",
            sub: "cognitive levels",
            icon: Layers,
            color: "text-sky-400",
            bg: "bg-sky-500/10",
          },
        ].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="glass-card p-5"
          >
            <div
              className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center mb-3`}
            >
              <s.icon
                className={`w-4.5 h-4.5 ${s.color}`}
                style={{ width: 18, height: 18 }}
              />
            </div>
            <div className={`text-xl font-display font-bold ${s.color}`}>
              {s.value}
            </div>
            <div className="text-sm text-slate-300">{s.label}</div>
            <div className="text-xs text-slate-500">{s.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Top priority skills bar chart */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card p-6"
      >
        <h3 className="text-sm font-semibold text-slate-300 mb-1">
          Adaptive Priority Scores
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          Composite score = gap (35%) + role weight (28%) + centrality (18%) +
          depth (12%) + forgetting (7%)
        </p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart
            data={priorityData}
            layout="vertical"
            margin={{ left: 0, right: 20, top: 0, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.04)"
            />
            <XAxis
              type="number"
              domain={[0, 100]}
              tick={{ fill: "#64748b", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: "#94a3b8", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={140}
            />
            <Tooltip
              {...tooltipStyle}
              formatter={(v: number, name: string) => [
                `${v}`,
                name === "priority" ? "Priority Score" : "Skill Gap %",
              ]}
            />
            <Bar dataKey="priority" name="Priority" radius={[0, 4, 4, 0]}>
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
      </motion.div>

      {/* Two-column charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hours by phase */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-6"
        >
          <h3 className="text-sm font-semibold text-slate-300 mb-1">
            Hours by Phase
          </h3>
          <p className="text-xs text-slate-500 mb-5">
            Personalized learning time per stage
          </p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={phaseHoursData}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.04)"
              />
              <XAxis
                dataKey="name"
                tick={{ fill: "#64748b", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fill: "#64748b", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                {...tooltipStyle}
                formatter={(v: number) => [`${v}h`, "Hours"]}
                labelFormatter={(label) => {
                  const d = phaseHoursData.find((p) => p.name === label);
                  return d?.label || label;
                }}
              />
              <Bar dataKey="hours" radius={[4, 4, 0, 0]}>
                {phaseHoursData.map((entry, i) => (
                  <Cell key={i} fill={phaseColors[i]} fillOpacity={0.7} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Domain distribution pie */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-6"
        >
          <h3 className="text-sm font-semibold text-slate-300 mb-1">
            Skills by Domain
          </h3>
          <p className="text-xs text-slate-500 mb-2">
            Distribution of gap skills across domains
          </p>
          <ResponsiveContainer width="100%" height={200}>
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
        </motion.div>
      </div>

      {/* BKT proficiency table */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="glass-card p-6"
      >
        <h3 className="text-sm font-semibold text-slate-300 mb-1">
          BKT-Adjusted Proficiency Profile
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          Bayesian Knowledge Tracing posterior estimates from resume signals
          (P_learn=0.3, P_slip=0.1, P_guess=0.2)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {Object.entries(pathway.bkt_profile)
            .sort((a, b) => b[1] - a[1])
            .map(([skillId, prof]) => (
              <div key={skillId} className="flex items-center gap-3 py-1.5">
                <span className="w-36 text-xs text-slate-400 font-mono truncate flex-shrink-0">
                  {skillId.replace(/_/g, "_")}
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${Math.round(prof * 100)}%`,
                      background:
                        prof >= 0.7
                          ? "#6ee7b7"
                          : prof >= 0.4
                            ? "#fbbf24"
                            : "#fb7185",
                    }}
                  />
                </div>
                <span
                  className="w-8 text-xs font-mono text-right flex-shrink-0"
                  style={{
                    color:
                      prof >= 0.7
                        ? "#6ee7b7"
                        : prof >= 0.4
                          ? "#fbbf24"
                          : "#fb7185",
                  }}
                >
                  {Math.round(prof * 100)}
                </span>
              </div>
            ))}
        </div>
      </motion.div>
    </div>
  );
}
