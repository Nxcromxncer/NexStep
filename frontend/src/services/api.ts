import axios from 'axios'
import type { AnalysisResponse, DiagnosticQuestion, RoleOption, SkillCatalogItem } from '../types'

const BASE_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
})

// ─── Roles ────────────────────────────────────────────────────────────────────

export async function getRoles(): Promise<RoleOption[]> {
  const res = await api.get<{ roles: RoleOption[] }>('/roles')
  return res.data.roles
}

// ─── Skills ───────────────────────────────────────────────────────────────────

export async function getSkills(): Promise<SkillCatalogItem[]> {
  const res = await api.get<{ skills: SkillCatalogItem[] }>('/skills')
  return res.data.skills
}

// ─── Analysis — Text ─────────────────────────────────────────────────────────

export async function analyzeText(
  resumeText: string,
  jdText: string,
  targetRole: string
): Promise<AnalysisResponse> {
  const res = await api.post<AnalysisResponse>('/analyze/text', {
    resume_text: resumeText,
    jd_text: jdText,
    target_role: targetRole,
  })
  return res.data
}

// ─── Analysis — File Upload ───────────────────────────────────────────────────

export async function analyzeUpload(
  targetRole: string,
  resumeFile?: File | null,
  jdFile?: File | null,
  resumeText?: string,
  jdText?: string
): Promise<AnalysisResponse> {
  const formData = new FormData()
  formData.append('target_role', targetRole)

  if (resumeFile) {
    formData.append('resume', resumeFile)
  } else if (resumeText) {
    formData.append('resume_text', resumeText)
  }

  if (jdFile) {
    formData.append('job_description', jdFile)
  } else if (jdText) {
    formData.append('jd_text', jdText)
  }

  const res = await api.post<AnalysisResponse>('/analyze/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data
}

// ─── Diagnostic ───────────────────────────────────────────────────────────────

export async function getDiagnosticQuestions(role: string): Promise<DiagnosticQuestion[]> {
  const res = await api.get<{ questions: DiagnosticQuestion[] }>(`/diagnostic/questions?role=${role}`)
  return res.data.questions
}

export async function analyzeDiagnostic(
  answers: Record<string, number>,
  targetRole: string
): Promise<AnalysisResponse> {
  const res = await api.post<AnalysisResponse>('/analyze/diagnostic', {
    answers,
    target_role: targetRole,
  })
  return res.data
}

// ─── Health ───────────────────────────────────────────────────────────────────

export async function healthCheck(): Promise<{ status: string; skills_in_graph: number }> {
  const res = await api.get('/health')
  return res.data
}

// ─── Error helpers ────────────────────────────────────────────────────────────

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.detail || error.message || 'API request failed'
  }
  if (error instanceof Error) return error.message
  return 'An unexpected error occurred'
}
