import { useState } from "react";
import { motion } from "framer-motion";
import {
  RotateCcw,
  LayoutDashboard,
  Map,
  BookOpen,
  BarChart2,
  FileText,
  Clock,
  Target,
} from "lucide-react";
import type { AnalysisResponse } from "../../types";
import OverviewPanel from "./OverviewPanel";
import RoadmapPanel from "./RoadmapPanel";
import ModulesPanel from "./ModulesPanel";
import InsightsPanel from "./InsightsPanel";

interface Props {
  result: AnalysisResponse;
  onReset: () => void;
}

type Tab = "overview" | "roadmap" | "modules" | "insights";

const tabs: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "roadmap", label: "Roadmap", icon: Map },
  { id: "modules", label: "Modules", icon: BookOpen },
  { id: "insights", label: "Insights", icon: BarChart2 },
];

export default function ResultsPage({ result, onReset }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const { pathway, extraction } = result;

  // Use JD extracted role title if available, else fallback to pathway.role
  const displayRole = extraction?.jd?.role_titles?.[0] || pathway.role;

  // Seniority from resume extraction
  const seniority = extraction?.resume?.seniority || null;

  // Experience years from resume
  const experienceYears = extraction?.resume?.experience_years || null;

  return (
    <div className="min-h-screen bg-ink-950">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-ink-950/90 backdrop-blur-md border-b border-white/[0.05]">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-signal/20 border border-signal/30 flex items-center justify-center">
                <span className="text-signal font-mono font-bold text-xs">
                  N
                </span>
              </div>
              <span className="font-display text-lg text-white">NexPath</span>
            </div>

            {/* Target role — from JD if available */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/[0.06]">
              <FileText className="w-3 h-3 text-slate-500" />
              <span className="text-xs text-slate-500">Target:</span>
              <span className="text-xs text-signal font-medium">
                {displayRole}
              </span>
            </div>

            {/* Seniority badge — only if extracted */}
            {seniority && (
              <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/20">
                <span className="text-xs text-violet-400 capitalize">
                  {seniority}
                </span>
              </div>
            )}

            {/* Experience years — only if extracted */}
            {experienceYears && (
              <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
                <Clock className="w-3 h-3 text-amber-400" />
                <span className="text-xs text-amber-400">
                  {experienceYears}y exp
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {/* Hours pill */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-ink-800 border border-white/[0.06]">
              <Clock className="w-3 h-3 text-slate-400" />
              <span className="text-xs text-slate-300 font-mono">
                {pathway.adjusted_hours}h
              </span>
            </div>

            {/* Completion pill */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-ink-800 border border-white/[0.06]">
              <div className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse-slow" />
              <span className="text-xs text-slate-300 font-mono">
                {pathway.completion_percentage}% ready
              </span>
            </div>

            <button
              onClick={onReset}
              className="btn-ghost text-sm py-2 px-4 flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New Analysis
            </button>
          </div>
        </div>

        {/* Progress bar under header */}
        <div className="h-0.5 bg-white/[0.04]">
          <div
            className="h-full bg-gradient-to-r from-signal/40 to-signal transition-all duration-1000"
            style={{ width: `${pathway.completion_percentage}%` }}
          />
        </div>

        {/* Tab bar */}
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-all duration-200 ${
                  activeTab === tab.id
                    ? "border-signal text-signal"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {activeTab === "overview" && (
            <OverviewPanel pathway={pathway} extraction={extraction!} />
          )}
          {activeTab === "roadmap" && <RoadmapPanel pathway={pathway} />}
          {activeTab === "modules" && (
            <ModulesPanel modules={pathway.modules} />
          )}
          {activeTab === "insights" && (
            <InsightsPanel pathway={pathway} extraction={extraction!} />
          )}
        </motion.div>
      </main>
    </div>
  );
}
