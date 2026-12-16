export type PrioritySectorKey =
  | 'pwd'
  | 'soloParent'
  | 'ip'
  | 'indigent'
  | 'fourPs'
  | 'athleteArtist'

export type CriteriaSortKey =
  | 'name_asc'
  | 'name_desc'
  | 'college_course'
  | 'year_level'
  | 'gwa_best'
  | 'income_lowest'
  | 'date_newest'
  | 'date_oldest'

export type CriteriaGroupKey = 'none' | 'college' | 'course' | 'yearLevel' | 'sex'

export type CriteriaColumnGroupId =
  | 'identity'
  | 'academic'
  | 'priority'
  | 'household'
  | 'address_family'

export type CriteriaColumnKey =
  | 'studentId'
  | 'referenceNumber'
  | 'fullName'
  | 'lastName'
  | 'givenName'
  | 'middleName'
  | 'extension'
  | 'sex'
  | 'age'
  | 'birthdate'
  | 'civilStatus'
  | 'religion'
  | 'mobileNumber'
  | 'emailAddress'
  | 'college'
  | 'collegeAbbr'
  | 'course'
  | 'courseAbbr'
  | 'major'
  | 'yearLevel'
  | 'studentClassification'
  | 'previousGwa'
  | 'academicHonors'
  | 'priorityTags'
  | 'pwdStatus'
  | 'soloParentStatus'
  | 'ipStatus'
  | 'indigentStatus'
  | 'athleteArtistStatus'
  | 'monthlyIncomeBracket'
  | 'totalMembers'
  | 'govAssistance'
  | 'mainSourceOfIncome'
  | 'currentBarangay'
  | 'currentMunicipality'
  | 'currentAddress'
  | 'fatherFullName'
  | 'motherFullName'
  | 'status'
  | 'createdAt'

export type CriteriaBlockId =
  | 'academic_core'
  | 'priority_sectors'
  | 'sex'
  | 'monthly_income'
  | 'academic_deep'
  | 'household_deep'
  | 'personal_location'
  | 'date_range'

export interface CriteriaFilterPayload {
  colleges: string[]
  courses: string[]
  majors: string[]
  yearLevels: string[]
  studentClassifications: string[]
  academicHonors: string[]
  gwaMin: number | null
  gwaMax: number | null
  sexes: string[]
  civilStatuses: string[]
  religions: string[]
  religionOther: string
  region: string
  province: string
  municipality: string
  barangay: string
  zipCode: string
  monthlyIncomeBrackets: string[]
  govAssistances: string[]
  govAssistanceOther: string
  mainIncomeSources: string[]
  mainIncomeSourceOther: string
  householdSizeMin: number | null
  householdSizeMax: number | null
  prioritySectors: PrioritySectorKey[]
  priorityMatchMode: 'any' | 'all'
  pwdTypes: string[]
  pwdTypeOther: string
  ipTribes: string[]
  ipTribeOther: string
  athleteLevels: string[]
  indigentTypes: string[]
  statuses: string[]
  excludeFlagged: boolean
  dateRange: 'all' | 'today' | '7days' | '30days' | 'custom'
  fromDate: string
  toDate: string
  search: string
  /** School cycle; sent with requests, "all" or empty means every cycle */
  schoolYear?: string
  semester?: string
  sortBy: CriteriaSortKey
}

export interface CriteriaApplicantRow {
  id: number
  referenceNumber: string
  studentId: string
  lastName: string
  givenName: string
  middleName: string
  extension: string
  fullName: string
  sex: string
  age: string
  birthdate: string
  civilStatus: string
  religion: string
  mobileNumber: string
  emailAddress: string
  college: string
  collegeAbbr: string
  course: string
  courseAbbr: string
  major: string
  yearLevel: string
  yearLevelNum: string
  studentClassification: string
  previousGwa: number | null
  previousGwaDisplay: string
  academicHonors: string
  currentBarangay: string
  currentMunicipality: string
  currentProvince: string
  currentRegion: string
  currentZipCode: string
  currentAddress: string
  headFullName: string
  headRelationship: string
  totalMembers: number
  monthlyIncomeBracket: string
  monthlyIncomeEstimate: number
  mainSourceOfIncome: string
  govAssistance: string
  fatherFullName: string
  motherFullName: string
  isPwd: boolean
  pwdType: string
  isSoloParent: boolean
  isIp: boolean
  ipTribe: string
  isAthleteArtist: boolean
  athleteType: string
  athleteHighestCompetition: string
  isIndigent: boolean
  indigentVerificationType: string
  is4Ps: boolean
  priorityTags: string[]
  status: string
  isFlagged: boolean
  flagReasons: string[]
  isAnnex1Eligible: boolean
  verifiedDocsCount: number
  totalDocsCount: number
  createdAt: string
}

export interface CriteriaFacets {
  colleges: Record<string, number>
  courses: Record<string, number>
  yearLevels: Record<string, number>
  sexes: Record<string, number>
  incomeBrackets: Record<string, number>
  prioritySectors: Record<PrioritySectorKey, number>
  statuses: Record<string, number>
}

export interface CriteriaListSummary {
  totalPool: number
  matchingCount: number
  annex1EligibleCount: number
  flaggedInPoolCount: number
  flaggedExcludedCount: number
}

export interface CriteriaListResponse {
  success: boolean
  summary: CriteriaListSummary
  facets: CriteriaFacets
  rows: CriteriaApplicantRow[]
}

export interface CriteriaColumnMeta {
  readonly key: CriteriaColumnKey
  readonly label: string
  readonly group: CriteriaColumnGroupId
  readonly align?: 'left' | 'center' | 'right'
  readonly mono?: boolean
}

export interface SavedCriteriaView {
  readonly id: string
  readonly name: string
  readonly description?: string
  readonly filters: Partial<CriteriaFilterPayload>
  readonly columns?: ReadonlyArray<CriteriaColumnKey>
  readonly groupBy?: CriteriaGroupKey
  readonly isBuiltIn?: boolean
}
