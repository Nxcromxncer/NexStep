import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Clock, BookOpen, Code2, FileText, Video, ChevronDown, ChevronUp,
  Zap, Filter, Lock, CheckCircle2
} from 'lucide-react'
import type { LearningModule } from '../../types'
import { PHASE_COLORS, BLOOM_ICONS, DIFFICULTY_LABEL } from '../../types'

interface Props {
  modules: LearningModule[]
}

const RESOURCE_ICONS: Record<string, typeof BookOpen> = {
  course:   BookOpen,
  docs:     FileText,
  practice: Code2,
  book:     BookOpen,
  video:    Video,
}

const RESOURCE_COLORS: Record<string, string> = {
  course:   'text-violet-400',
  docs:     'text-sky-400',
  practice: 'text-signal',
  book:     'text-amber-400',
  video:    'text-rose-400',
}

type SortKey = 'priority' | 'phase' | 'hours' | 'gap'
type PhaseFilter = 0 | 1 | 2 | 3 | 4

function DifficultyBar({ value }: { value: number }) {
  const bars = 5
  const filled = Math.round(value * bars)
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className={`w-3 h-1.5 rounded-full ${
            i < filled ? 'bg-signal' : 'bg-white/10'
          }`}
        />
      ))}
    </div>
  )
}

export default function ModulesPanel({ modules }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('priority')
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>(0)

  const sorted = [...modules]
    .filter(m => phaseFilter === 0 || m.phase === phaseFilter)
    .sort((a, b) => {
      if (sortKey === 'priority') return b.priority_score - a.priority_score
      if (sortKey === 'phase')    return a.phase - b.phase
      if (sortKey === 'hours')    return a.adjusted_hours - b.adjusted_hours
      if (sortKey === 'gap')      return b.proficiency_gap - a.proficiency_gap
      return 0
    })

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-slate-500" />
          <span className="text-xs text-slate-500">Filter:</span>
          {([0,1,2,3,4] as PhaseFilter[]).map(p => (
            <button
              key={p}
              onClick={() => setPhaseFilter(p)}
              className={`px-3 py-1 rounded-lg text-xs font-mono transition-all ${
                phaseFilter === p
                  ? 'bg-signal/15 text-signal border border-signal/30'
                  : 'text-slate-400 hover:text-slate-300 hover:bg-white/5'
              }`}
            >
              {p === 0 ? 'All' : `Phase ${p}`}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Sort:</span>
          {(['priority','phase','hours','gap'] as SortKey[]).map(k => (
            <button
              key={k}
              onClick={() => setSortKey(k)}
              className={`px-3 py-1 rounded-lg text-xs capitalize transition-all ${
                sortKey === k
                  ? 'bg-white/10 text-slate-200'
                  : 'text-slate-500 hover:text-slate-400'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {/* Module count */}
      <p className="text-xs text-slate-500">
        Showing {sorted.length} of {modules.length} modules
      </p>

      {/* Module cards */}
      <div className="space-y-3">
        {sorted.map((mod, i) => {
          const colors = PHASE_COLORS[mod.phase]
          const isOpen = expandedId === mod.skill_id
          const bloomIcon = BLOOM_ICONS[mod.tags[0]] || BLOOM_ICONS['Apply']

          return (
            <motion.div
              key={mod.skill_id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.04, 0.4) }}
              className={`glass-card border overflow-hidden ${
                isOpen ? `${colors?.border}/30` : 'border-white/[0.06]'
              }`}
            >
              {/* Module header */}
              <button
                onClick={() => setExpandedId(isOpen ? null : mod.skill_id)}
                className="w-full p-4 flex items-start gap-4 text-left hover:bg-white/[0.02] transition-colors"
              >
                {/* Phase badge */}
                <div className={`
                  mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center flex-shrink-0
                  ${colors?.bg} ${colors?.border}
                `}>
                  <span className={`text-xs font-mono font-bold ${colors?.text}`}>{mod.phase}</span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-3 mb-2">
                    <h3 className="font-semibold text-slate-100 text-sm leading-tight">
                      {mod.skill_name}
                    </h3>
                    {!mod.prerequisites_met && (
                      <span className="flex-shrink-0 flex items-center gap-1 text-xs text-amber-400/80 mt-0.5">
                        <Lock className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-xs text-slate-500">{mod.domain} · {mod.subdomain}</span>
                    <DifficultyBar value={mod.difficulty} />
                    <span className="text-xs text-slate-500">{DIFFICULTY_LABEL(mod.difficulty)}</span>
                    {mod.tags.slice(0, 3).map(tag => (
                      <span key={tag} className="px-2 py-0.5 rounded bg-white/5 text-xs text-slate-500 font-mono">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex-shrink-0 text-right space-y-1">
                  <div className="flex items-center gap-2 justify-end">
                    <Clock className="w-3 h-3 text-slate-500" />
                    <span className="text-sm font-mono font-semibold text-slate-200">{mod.adjusted_hours}h</span>
                  </div>
                  <div className="flex items-center gap-1 justify-end">
                    <Zap className="w-3 h-3 text-amber-400" />
                    <span className="text-xs font-mono text-slate-400">{Math.round(mod.priority_score * 100)}</span>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 ml-auto" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 ml-auto" />
                  )}
                </div>
              </button>

              {/* Expanded details */}
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="border-t border-white/[0.06] p-4 space-y-4"
                >
                  {/* Stats row */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Gap to Fill', value: `${Math.round(mod.proficiency_gap * 100)}%`, color: 'text-rose-400' },
                      { label: 'Adjusted Time', value: `${mod.adjusted_hours}h`, color: 'text-signal' },
                      { label: 'Baseline Time', value: `${mod.estimated_hours}h`, color: 'text-slate-400' },
                      { label: 'Priority Score', value: `${Math.round(mod.priority_score * 100)}/100`, color: 'text-amber-400' },
                    ].map(s => (
                      <div key={s.label} className="bg-white/[0.03] rounded-lg p-3">
                        <div className={`text-base font-mono font-semibold ${s.color}`}>{s.value}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{s.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Description */}
                  <p className="text-sm text-slate-400 leading-relaxed">{mod.description}</p>

                  {/* Resources */}
                  <div>
                    <h4 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-3">
                      Curated Resources
                    </h4>
                    <div className="space-y-2">
                      {mod.resources.map((res, ri) => {
                        const Icon = RESOURCE_ICONS[res.type] || BookOpen
                        const iconColor = RESOURCE_COLORS[res.type] || 'text-slate-400'
                        return (
                          <div
                            key={ri}
                            className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.03] hover:bg-white/[0.05] transition-colors cursor-pointer"
                          >
                            <Icon className={`w-4 h-4 flex-shrink-0 ${iconColor}`} />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm text-slate-300 truncate">{res.title}</div>
                              <div className="text-xs text-slate-500">{res.platform} · {res.level}</div>
                            </div>
                            <span className="text-xs font-mono text-slate-500 flex-shrink-0">
                              {res.hours}h
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Spaced repetition schedule */}
                  <div>
                    <h4 className="text-xs font-mono text-slate-500 uppercase tracking-wider mb-3">
                      Spaced Repetition Schedule
                    </h4>
                    <div className="flex gap-2 flex-wrap">
                      {['Day 1', 'Day 3', 'Week 1', 'Week 3', 'Month 2'].map((t, ti) => (
                        <div
                          key={t}
                          className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.06] text-center"
                        >
                          <div className="text-xs font-mono text-slate-300">{t}</div>
                          <div className="text-xs text-slate-600">Review</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}
