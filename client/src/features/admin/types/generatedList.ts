import type { CriteriaApplicantRow, CriteriaFilterPayload } from "./criteriaList"
import type { SawCriterionKey, SawWeights, ScholarshipProgram } from "./decisionSupport"

export type ListDecision = "Pending" | "Awarded" | "Not Awarded"
export type GeneratedListStatus = "Generated" | "Finalized"

export interface SawCriterionBreakdown {
  raw: number | null
  normalized: number
  weight: number
  points: number
  missing: boolean
}

export interface GeneratedListEntry {
  id: number
  listId: number
  applicationId: number
  rank: number
  score: number
  breakdown: Record<SawCriterionKey, SawCriterionBreakdown>
  snapshot: CriteriaApplicantRow
  alreadyAwarded: string | null
  decision: ListDecision
  decidedAt: string | null
}

interface GeneratedListBase {
  id: number
  programId: number
  title: string
  schoolYear: string
  semester: string
  criteriaSnapshot: CriteriaFilterPayload
  weightsSnapshot: SawWeights
  status: GeneratedListStatus
  generatedAt: string
  finalizedAt: string | null
  generatedBy: { name: string | null; email: string } | null
}

export interface GeneratedListSummary extends GeneratedListBase {
  program: Pick<ScholarshipProgram, "id" | "name" | "slots">
  awardedCount: number
  _count: { entries: number }
}

export interface GeneratedListDetail extends GeneratedListBase {
  program: ScholarshipProgram
  entries: GeneratedListEntry[]
}
