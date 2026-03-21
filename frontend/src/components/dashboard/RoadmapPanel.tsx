import { useState } from 'react'
import { motion } from 'framer-motion'
import { Clock, ChevronDown, ChevronUp, CheckCircle2, Lock, Zap } from 'lucide-react'
import type { LearningPathway } from '../../types'
import { PHASE_COLORS, BLOOM_ICONS, DIFFICULTY_LABEL } from '../../types'

interface Props {
  pathway: LearningPathway
}

export default function RoadmapPanel({ pathway }: Props) {
  const [expandedPhase, setExpandedPhase] = useState<number>(1)

  const totalHours = pathway.phases.reduce((s, p) => s + p.total_hours, 0)

  return (
    <div className="space-y-6">
      {/* Header summary */}
      <div className="glass-card p-6 flex flex-wrap items-center gap-6">
        <div>
          <div className="text-2xl font-display font-bold text-white">{pathway.adjusted_hours}h</div>
          <div className="text-xs text-slate-500 mt-0.5">Personalized learning time</div>
        </div>
        <div className="w-px h-10 bg-white/10" />
        <div>
          <div className="text-2xl font-display font-bold text-slate-300">{pathway.total_estimated_hours}h</div>
          <div className="text-xs text-slate-500 mt-0.5">Baseline (zero experience)</div>
        </div>
        <div className="w-px h-10 bg-white/10" />
        <div>
          <div className="text-2xl font-display font-bold text-signal">
            {Math.round((1 - pathway.adjusted_hours / Math.max(pathway.total_estimated_hours, 1)) * 100)}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Time saved by prior knowledge</div>
        </div>
        <div className="ml-auto">
          <div className="text-xs text-slate-500 text-right mb-1">Overall Progress</div>
          <div className="flex items-center gap-3">
            <div className="w-48 h-2 rounded-full bg-white/5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-signal/70 to-signal"
                style={{ width: `${pathway.completion_percentage}%` }}
              />
            </div>
            <span className="text-sm font-mono text-signal">{pathway.completion_percentage}%</span>
          </div>
        </div>
      </div>

      {/* Phase timeline */}
      <div className="relative">
        {/* Vertical line */}
        <div className="absolute left-8 top-0 bottom-0 w-px bg-white/[0.06] hidden md:block" />

        <div className="space-y-4">
          {pathway.phases.map((phase, phaseIdx) => {
            const colors = PHASE_COLORS[phase.phase]
            const isOpen = expandedPhase === phase.phase

            return (
              <motion.div
                key={phase.phase}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: phaseIdx * 0.1, duration: 0.4 }}
                className="md:pl-20 relative"
              >
                {/* Phase dot */}
                <div className={`
                  absolute left-4 top-5 w-8 h-8 rounded-full border-2 hidden md:flex
                  items-center justify-center text-xs font-mono font-bold
                  ${colors?.bg} ${colors?.border} ${colors?.text}
                `}>
                  {phase.phase}
                </div>

                <div className={`glass-card border ${colors?.border}/20 overflow-hidden`}>
                  {/* Phase header */}
                  <button
                    onClick={() => setExpandedPhase(isOpen ? 0 : phase.phase)}
                    className="w-full p-5 flex items-center justify-between text-left"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`phase-badge ${colors?.bg} ${colors?.border} ${colors?.text} border md:hidden`}>
                        P{phase.phase}
                      </div>
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-white">{phase.name}</h3>
                        </div>
                        <div className="flex items-center gap-4 mt-1">
                          <span className="text-xs text-slate-500">{phase.skill_count} skills</span>
                          <span className="text-xs text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {phase.total_hours}h
                          </span>
                        </div>
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    )}
                  </button>

                  {/* Skills list */}
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3 }}
                      className="border-t border-white/[0.05] divide-y divide-white/[0.04]"
                    >
                      {phase.skills.map((skill, skillIdx) => {
                        const fullModule = pathway.modules.find(m => m.skill_id === skill.skill_id)
                        const currentProf = pathway.bkt_profile[skill.skill_id] || 0
                        const bloomIcon = BLOOM_ICONS[skill.bloom_level] || '📚'
                        const prereqsMet = fullModule?.prerequisites_met ?? true

                        return (
                          <motion.div
                            key={skill.skill_id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: skillIdx * 0.05 }}
                            className="p-4 flex items-start gap-4 hover:bg-white/[0.02] transition-colors"
                          >
                            {/* Order indicator */}
                            <div className="flex-shrink-0 w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center">
                              <span className="text-xs font-mono text-slate-500">{skillIdx + 1}</span>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-2">
                                <span className="font-medium text-slate-200 text-sm">{skill.skill_name}</span>
                                {!prereqsMet && (
                                  <span className="flex items-center gap-1 text-xs text-amber-400">
                                    <Lock className="w-3 h-3" />
                                    Needs prereqs
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-4 flex-wrap">
                                <span className="text-xs text-slate-500">{skill.domain}</span>
                                <span className="text-xs text-slate-600">·</span>
                                <span className="text-xs text-slate-500">{DIFFICULTY_LABEL(skill.difficulty)}</span>
                                <span className="text-xs text-slate-600">·</span>
                                <span className="text-xs text-slate-500 flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {skill.adjusted_hours}h
                                </span>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-slate-400">
                                  {bloomIcon} {skill.bloom_level}
                                </span>
                              </div>

                              {/* Progress bar */}
                              <div className="mt-2 flex items-center gap-2">
                                <div className="flex-1 h-1 rounded-full bg-white/5">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-white/20 to-signal"
                                    style={{ width: `${Math.round(currentProf * 100)}%` }}
                                  />
                                </div>
                                <span className="text-xs font-mono text-slate-500">
                                  {Math.round(currentProf * 100)}%
                                </span>
                              </div>
                            </div>

                            {/* Priority badge */}
                            <div className="flex-shrink-0 text-right">
                              <div className="flex items-center gap-1 text-xs text-slate-500 justify-end">
                                <Zap className="w-3 h-3 text-amber-400" />
                                <span className="font-mono">{Math.round(skill.priority_score * 100)}</span>
                              </div>
                              <div className="text-xs text-slate-600">priority</div>
                            </div>
                          </motion.div>
                        )
                      })}
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Strong skills */}
      {pathway.strong_skills_count > 0 && (
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle2 className="w-4 h-4 text-signal" />
            <h3 className="text-sm font-semibold text-slate-300">
              Already Mastered ({pathway.strong_skills_count} skills)
            </h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(pathway.bkt_profile)
              .filter(([, prof]) => prof >= 0.6)
              .sort((a, b) => b[1] - a[1])
              .map(([skillId, prof]) => (
                <div
                  key={skillId}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-signal/5 border border-signal/15"
                >
                  <CheckCircle2 className="w-3 h-3 text-signal" />
                  <span className="text-xs text-slate-300 font-medium">
                    {skillId.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs font-mono text-signal">{Math.round(prof * 100)}%</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
