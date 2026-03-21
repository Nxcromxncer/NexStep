// ─── API Response Types ───────────────────────────────────────────────────────

export interface Resource {
  type: 'course' | 'docs' | 'practice' | 'book' | 'video'
  title: string
  platform: string
  hours: number
  level: string
}

export interface LearningModule {
  skill_id: string
  skill_name: string
  domain: string
  subdomain: string
  difficulty: number
  priority_score: number
  estimated_hours: number
  adjusted_hours: number
  proficiency_gap: number
  resources: Resource[]
  prerequisites_met: boolean
  phase: number
  description: string
  tags: string[]
}

export interface Phase {
  phase: number
  name: string
  skills: {
    skill_id: string
    skill_name: string
    domain: string
    difficulty: number
    adjusted_hours: number
    priority_score: number
    bloom_level: string
    tags: string[]
  }[]
  total_hours: number
  skill_count: number
}

export interface LearningPathway {
  learner_id: string
  role: string
  total_skills: number
  gap_skills_count: number
  strong_skills_count: number
  total_estimated_hours: number
  adjusted_hours: number
  completion_percentage: number
  phases: Phase[]
  modules: LearningModule[]
  skill_radar: Record<string, number>
  bkt_profile: Record<string, number>
  recommendations: string[]
}

export interface ExtractionSummary {
  skills_found?: number
  skills_required?: number
  raw_skills: string[]
  experience_years: number | null
  seniority: string
  role_titles: string[]
  education?: string[]
  method: 'llm' | 'pattern' | 'none'
  confidence?: number
}

export interface AnalysisResponse {
  pathway: LearningPathway
  extraction?: {
    resume: ExtractionSummary
    jd: ExtractionSummary
  }
}

export type AppView = 'landing' | 'upload' | 'diagnostic' | 'results' | 'diagnostic-results'

export type ResultMode = 'resume' | 'diagnostic'

export type InputMode = 'upload' | 'text' | 'diagnostic'

export interface UploadState {
  resumeFile: File | null
  jdFile: File | null
  resumeText: string
  jdText: string
  targetRole: string
  inputMode: InputMode
}

export interface DiagnosticAnswer {
  skill_id: string
  skill_name: string
  domain: string
  answer: number
}

export interface DiagnosticQuestion {
  skill_id: string
  skill_name: string
  domain: string
  question: string
  options: { value: number; label: string }[]
}

export interface SkillCatalogItem {
  id: string
  name: string
  domain: string
  subdomain: string
  difficulty: number
  hours: number
  tags: string[]
}

export interface RoleOption {
  id: string
  name: string
}

export interface RadarDataPoint {
  domain: string
  current: number
  target: number
  fullMark: number
}

export const DOMAIN_COLORS: Record<string, string> = {
  'Software Engineering': '#6ee7b7',
  'Data Science':         '#a78bfa',
  'DevOps':               '#fbbf24',
  'Cloud':                '#38bdf8',
  'Cybersecurity':        '#fb7185',
  'Product':              '#f97316',
}

export const PHASE_COLORS: Record<number, { bg: string; border: string; text: string; label: string }> = {
  1: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', label: 'Foundation' },
  2: { bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   text: 'text-amber-400',   label: 'Application' },
  3: { bg: 'bg-violet-500/10',  border: 'border-violet-500/30',  text: 'text-violet-400',  label: 'Mastery' },
  4: { bg: 'bg-rose-500/10',    border: 'border-rose-500/30',    text: 'text-rose-400',    label: 'Expert' },
}

export const BLOOM_ICONS: Record<string, string> = {
  Remember:   '🧠',
  Understand: '📖',
  Apply:      '⚡',
  Analyze:    '🔬',
  Evaluate:   '⚖️',
  Create:     '🚀',
}

export const DIFFICULTY_LABEL = (d: number): string => {
  if (d < 0.25) return 'Beginner'
  if (d < 0.45) return 'Foundational'
  if (d < 0.65) return 'Intermediate'
  if (d < 0.8)  return 'Advanced'
  return 'Expert'
}