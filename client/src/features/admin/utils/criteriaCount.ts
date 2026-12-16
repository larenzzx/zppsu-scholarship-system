import { DEFAULT_CRITERIA_FILTERS } from "../constants/criteriaCatalog"
import type { CriteriaFilterPayload } from "../types/criteriaList"

/** Number of filter groups in use (moved from CriteriaListBuilderTab so programs can reuse it). */
export const countActiveCriteria = (filters: CriteriaFilterPayload): number => {
  let count = 0
  if (filters.colleges.length) count += 1
  if (filters.courses.length) count += 1
  if (filters.majors.length) count += 1
  if (filters.yearLevels.length) count += 1
  if (filters.sexes.length) count += 1
  if (filters.monthlyIncomeBrackets.length) count += 1
  if (filters.prioritySectors.length) count += 1
  if (filters.pwdTypes.length) count += 1
  if (filters.ipTribes.length) count += 1
  if (filters.indigentTypes.length) count += 1
  if (filters.athleteLevels.length) count += 1
  if (filters.studentClassifications.length) count += 1
  if (filters.academicHonors.length) count += 1
  if (filters.gwaMin !== null || filters.gwaMax !== null) count += 1
  if (filters.govAssistances.length) count += 1
  if (filters.mainIncomeSources.length) count += 1
  if (filters.householdSizeMin !== null || filters.householdSizeMax !== null) count += 1
  if (filters.civilStatuses.length) count += 1
  if (filters.religions.length) count += 1
  if (
    filters.region.trim() ||
    filters.province.trim() ||
    filters.municipality.trim() ||
    filters.barangay.trim() ||
    filters.zipCode.trim()
  ) {
    count += 1
  }
  if (filters.dateRange !== "all") count += 1
  return count
}

/** Program criteria are stored as a partial payload; fill the gaps with the builder defaults. */
export const withDefaultCriteria = (criteria: Partial<CriteriaFilterPayload>): CriteriaFilterPayload => ({
  ...DEFAULT_CRITERIA_FILTERS,
  ...criteria,
  statuses: [...DEFAULT_CRITERIA_FILTERS.statuses],
  search: "",
})

export const countProgramCriteria = (criteria: Partial<CriteriaFilterPayload>): number =>
  countActiveCriteria(withDefaultCriteria(criteria))
