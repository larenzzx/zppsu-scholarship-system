import type { CriteriaFilterPayload, PrioritySectorKey } from "./criteriaList"

export interface OfficialUploadRecord {
  id: number
  fileName: string
  uploadDate: string
  recordCount: number
  programName?: string
  flaggedCount?: number
  fileHashShort?: string | null
}

export interface UploadDetailScholarRecord {
  id: number
  lastName: string
  firstName: string
  middleName: string
  scholarshipProgram: string
  listReference: string
  studentId: string
  matchedApplications: Array<{
    id: number
    referenceNumber: string
    fullName: string
  }>
}

export interface UploadRecordsResponse {
  upload: OfficialUploadRecord
  total: number
  page: number
  limit: number
  totalPages: number
  records: UploadDetailScholarRecord[]
}

export interface FlaggedApplicationRecord {
  id: number
  dateFlagged: string
  matchReason: string
  application: {
    id?: number
    referenceNumber: string
    lastName: string
    givenName: string
  }
  officialRecord: {
    listReference?: string | null
    scholarshipProgram: string
  }
}

export type SawCriterionKey = 'gwa' | 'income' | 'sector' | 'household'

export type SawWeights = Record<SawCriterionKey, number>

export interface ScholarshipProgram {
  id: number
  name: string
  sponsor: string | null
  description: string | null
  slots: number | null
  criteria: Partial<CriteriaFilterPayload>
  weights: SawWeights
  targetSectors: PrioritySectorKey[]
  isActive: boolean
  createdAt: string
  updatedAt: string
  _count?: { lists: number }
}

export type ScholarshipProgramInput = Partial<
  Pick<ScholarshipProgram, 'name' | 'sponsor' | 'description' | 'slots' | 'criteria' | 'weights' | 'targetSectors' | 'isActive'>
>
