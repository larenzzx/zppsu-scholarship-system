import type { CriteriaColumnKey, CriteriaFilterPayload } from '../types/criteriaList'

export const BASE_ROSTER_COLUMNS: ReadonlyArray<CriteriaColumnKey> = [
  'studentId',
  'fullName',
  'collegeAbbr',
  'courseAbbr',
  'yearLevel',
]

export interface DynamicColumnsResult {
  readonly columns: CriteriaColumnKey[]
  readonly criteriaColumns: ReadonlySet<CriteriaColumnKey>
}

/**
 * Derives the exact table columns to display from the currently active criteria and sort order.
 * Starts from the compact core scholar roster and appends only the fields matching what the admin picked.
 */
export const deriveDynamicColumns = (filters: CriteriaFilterPayload): DynamicColumnsResult => {
  const columns: CriteriaColumnKey[] = [...BASE_ROSTER_COLUMNS]
  const criteriaColumns = new Set<CriteriaColumnKey>()

  const add = (key: CriteriaColumnKey) => {
    if (!columns.includes(key)) {
      columns.push(key)
    }
    criteriaColumns.add(key)
  }

  if (filters.majors.length > 0) add('major')
  if (filters.sexes.length > 0) add('sex')

  if (filters.gwaMin !== null || filters.gwaMax !== null || filters.sortBy === 'gwa_best') {
    add('previousGwa')
  }
  if (filters.academicHonors.length > 0) add('academicHonors')
  if (filters.studentClassifications.length > 0) add('studentClassification')

  if (filters.monthlyIncomeBrackets.length > 0 || filters.sortBy === 'income_lowest') {
    add('monthlyIncomeBracket')
  }
  if (filters.govAssistances.length > 0) add('govAssistance')
  if (filters.mainIncomeSources.length > 0) add('mainSourceOfIncome')
  if (filters.householdSizeMin !== null || filters.householdSizeMax !== null) {
    add('totalMembers')
  }

  if (filters.prioritySectors.length > 0) add('priorityTags')
  if (filters.pwdTypes.length > 0) add('pwdStatus')
  if (filters.ipTribes.length > 0) add('ipStatus')
  if (filters.indigentTypes.length > 0) add('indigentStatus')
  if (filters.athleteLevels.length > 0) add('athleteArtistStatus')

  if (filters.civilStatuses.length > 0) add('civilStatus')
  if (filters.religions.length > 0) add('religion')
  if (filters.region.trim().length > 0 || filters.province.trim().length > 0 || filters.zipCode.trim().length > 0) {
    add('currentAddress')
  }
  if (filters.municipality.trim().length > 0) add('currentMunicipality')
  if (filters.barangay.trim().length > 0) add('currentBarangay')

  if (
    filters.dateRange !== 'all' ||
    filters.sortBy === 'date_newest' ||
    filters.sortBy === 'date_oldest'
  ) {
    add('createdAt')
  }

  return { columns, criteriaColumns }
}
