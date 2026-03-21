import { motion } from "framer-motion";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  Target,
  TrendingUp,
  Lightbulb,
  Brain,
} from "lucide-react";
import type {
  LearningPathway,
  ExtractionSummary,
  RadarDataPoint,
} from "../../types";
import { PHASE_COLORS } from "../../types";

interface Props {
  pathway: LearningPathway;
  extraction: {
    resume: ExtractionSummary;
    jd: ExtractionSummary;
  };
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  }),
};

export default function OverviewPanel({ pathway, extraction }: Props) {
  const radarData: RadarDataPoint[] = Object.entries(pathway.skill_radar).map(
    ([domain, ratio]) => ({
      domain: domain.replace("Software Engineering", "SW Eng"),
      current: Math.round(ratio * 100),
      target: 100,
      fullMark: 100,
    }),
  );

  const stats = [
    {
      label: "Role Readiness",
      value: `${pathway.completion_percentage}%`,
      sub: `${pathway.strong_skills_count} skills mastered`,
      icon: Target,
      color: "text-signal",
      bg: "bg-signal/10",
    },
    {
      label: "Skills to Learn",
      value: pathway.gap_skills_count,
      sub: `Across ${pathway.phases.length} phases`,
      icon: TrendingUp,
      color: "text-amber-400",
      bg: "bg-amber-500/10",
    },
    {
      label: "Adjusted Hours",
      value: `${pathway.adjusted_hours}h`,
      sub: `Down from ${pathway.total_estimated_hours}h baseline`,
      icon: Clock,
      color: "text-violet-400",
      bg: "bg-violet-500/10",
    },
    {
      label: "BKT Confidence",
      value: `${Math.round((extraction.resume.confidence || 0.7) * 100)}%`,
      sub: `Extraction: ${extraction.resume.method}`,
      icon: Brain,
      color: "text-sky-400",
      bg: "bg-sky-500/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            custom={i}
            variants={fadeUp}
            initial="hidden"
            animate="show"
            className="glass-card p-5"
          >
            <div className="flex items-start justify-between mb-3">
              <div
                className={`w-9 h-9 rounded-xl ${stat.bg} flex items-center justify-center`}
              >
                <stat.icon
                  className={`${stat.color}`}
                  style={{ width: 18, height: 18 }}
                />
              </div>
            </div>
            <div
              className={`text-2xl font-display font-bold ${stat.color} mb-1`}
            >
              {stat.value}
            </div>
            <div className="text-sm text-slate-300 font-medium leading-none">
              {stat.label}
            </div>
            <div className="text-xs text-slate-500 mt-1">{stat.sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Radar + skill gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <motion.div
          custom={4}
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="glass-card p-6 lg:col-span-2"
        >
          <h3 className="text-sm font-semibold text-slate-300 mb-1">
            Domain Proficiency
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Current vs. role requirement
          </p>
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart
              data={radarData}
              margin={{ top: 10, right: 10, bottom: 10, left: 10 }}
            >
              <PolarGrid stroke="rgba(255,255,255,0.06)" />
              <PolarAngleAxis
                dataKey="domain"
                tick={{ fill: "#64748b", fontSize: 10, fontFamily: "DM Sans" }}
              />
              <Radar
                name="Target"
                dataKey="target"
                stroke="rgba(110,231,183,0.15)"
                fill="rgba(110,231,183,0.05)"
                strokeWidth={1}
              />
              <Radar
                name="Current"
                dataKey="current"
                stroke="#6ee7b7"
                fill="rgba(110,231,183,0.15)"
                strokeWidth={2}
                dot={{ fill: "#6ee7b7", r: 3 }}
              />
              <Tooltip
                contentStyle={{
                  background: "#161820",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  fontSize: 12,
                  color: "#e2e8f0",
                }}
                formatter={(value: number) => [`${value}%`, ""]}
              />
            </RadarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          custom={5}
          variants={fadeUp}
          initial="hidden"
          animate="show"
          className="glass-card p-6 lg:col-span-3"
        >
          <h3 className="text-sm font-semibold text-slate-300 mb-1">
            Skill Gap Analysis
          </h3>
          <p className="text-xs text-slate-500 mb-5">
            Top gaps sorted by adaptive priority
          </p>
          <div className="space-y-3">
            {pathway.modules.slice(0, 7).map((mod) => {
              const current = pathway.bkt_profile[mod.skill_id] || 0;
              const required = current + mod.proficiency_gap;
              return (
                <div key={mod.skill_id}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-200">
                        {mod.skill_name}
                      </span>
                      <span
                        className={`phase-badge ${PHASE_COLORS[mod.phase]?.bg} ${PHASE_COLORS[mod.phase]?.border} ${PHASE_COLORS[mod.phase]?.text} border`}
                      >
                        P{mod.phase}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>
                        {Math.round(current * 100)}% →{" "}
                        {Math.round(required * 100)}%
                      </span>
                      <span className="font-mono text-slate-400">
                        {mod.adjusted_hours}h
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-1000 relative"
                      style={{
                        width: `${Math.round(required * 100)}%`,
                        background:
                          "linear-gradient(90deg, rgba(110,231,183,0.3), #6ee7b7)",
                      }}
                    >
                      <div
                        className="absolute top-0 left-0 h-full rounded-full bg-signal/40"
                        style={{
                          width: `${required > 0 ? Math.round((current / required) * 100) : 0}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Phase summary */}
      <motion.div
        custom={6}
        variants={fadeUp}
        initial="hidden"
        animate="show"
        className="glass-card p-6"
      >
        <h3 className="text-sm font-semibold text-slate-300 mb-1">
          Learning Phases
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          Bloom's Taxonomy — staged cognitive progression
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {pathway.phases.map((phase) => {
            const colors = PHASE_COLORS[phase.phase];
            return (
              <div
                key={phase.phase}
                className={`rounded-xl p-4 border ${colors?.bg} ${colors?.border}`}
              >
                <div
                  className={`text-xs font-mono font-bold mb-2 ${colors?.text}`}
                >
                  PHASE {phase.phase}
                </div>
                <div className="text-white font-semibold text-sm mb-1 leading-tight">
                  {phase.name.split(" — ")[1] || phase.name}
                </div>
                <div className="text-xs text-slate-400 mt-3 flex items-center justify-between">
                  <span>{phase.skill_count} skills</span>
                  <span className="font-mono">{phase.total_hours}h</span>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Recommendations */}
      <motion.div
        custom={7}
        variants={fadeUp}
        initial="hidden"
        animate="show"
        className="glass-card p-6"
      >
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center">
            <Lightbulb className="w-4 h-4 text-amber-400" />
          </div>
          <h3 className="text-sm font-semibold text-slate-300">
            AI Recommendations
          </h3>
        </div>
        <div className="space-y-3">
          {pathway.recommendations.map((rec, i) => (
            <div key={i} className="flex gap-3 items-start">
              <div className="w-5 h-5 rounded-full bg-signal/10 border border-signal/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-signal text-xs font-mono font-bold">
                  {i + 1}
                </span>
              </div>
              <p className="text-slate-300 text-sm leading-relaxed">{rec}</p>
            </div>
          ))}
        </div>
      </motion.div>

      {/* Extraction summary — resume + JD */}
      <motion.div
        custom={8}
        variants={fadeUp}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
      >
        {[
          {
            title: "Resume Extraction",
            data: extraction.resume,
            icon: CheckCircle2,
            color: "text-signal",
            bg: "bg-signal/10",
          },
          {
            title: "JD Extraction",
            data: extraction.jd,
            icon: AlertTriangle,
            color: "text-amber-400",
            bg: "bg-amber-500/10",
          },
        ].map(({ title, data, icon: Icon, color, bg }) => (
          <div key={title} className="glass-card p-5">
            <div className="flex items-center gap-2 mb-4">
              <div
                className={`w-7 h-7 rounded-lg ${bg} flex items-center justify-center`}
              >
                <Icon className={`w-3.5 h-3.5 ${color}`} />
              </div>
              <span className="text-sm font-semibold text-slate-300">
                {title}
              </span>
              <span className="ml-auto text-xs font-mono text-slate-500 uppercase">
                {data.method}
              </span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Skills detected</span>
                <span className="text-slate-300 font-mono">
                  {data.skills_found ?? data.skills_required ?? 0}
                </span>
              </div>
              {data.experience_years !== undefined &&
                data.experience_years !== null && (
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Experience</span>
                    <span className="text-slate-300 font-mono">
                      {data.experience_years} years
                    </span>
                  </div>
                )}
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Seniority</span>
                <span className="text-slate-300 capitalize">
                  {data.seniority}
                </span>
              </div>
              {data.raw_skills?.length > 0 && (
                <div className="pt-2">
                  <div className="text-xs text-slate-500 mb-2">
                    Detected skills
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {data.raw_skills.slice(0, 10).map((s) => (
                      <span
                        key={s}
                        className="px-2 py-0.5 rounded-md bg-white/5 text-xs text-slate-400 font-mono"
                      >
                        {s}
                      </span>
                    ))}
                    {data.raw_skills.length > 10 && (
                      <span className="text-xs text-slate-600">
                        +{data.raw_skills.length - 10} more
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </motion.div>
    </div>
  );
}
