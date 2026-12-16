import { PRIORITY_SECTOR_OPTIONS } from "../constants/criteriaCatalog"
import type { CriteriaFilterPayload } from "../types/criteriaList"

const range = (min: number | null, max: number | null) =>
  min !== null && max !== null ? `${min}–${max}` : min !== null ? `≥ ${min}` : `≤ ${max}`

/** Human-readable chips for the filters frozen in a generated list. */
export const describeCriteria = (f: CriteriaFilterPayload): string[] => {
  const parts: string[] = []
  const add = (label: string, values: ReadonlyArray<string> | undefined) => {
    if (values?.length) parts.push(`${label}: ${values.join(", ")}`)
  }
  add("College", f.colleges)
  add("Program", f.courses)
  add("Major", f.majors)
  add("Year level", f.yearLevels)
  add("Sex", f.sexes)
  add("Income", f.monthlyIncomeBrackets)
  if (f.prioritySectors?.length) {
    const labels = f.prioritySectors.map((k) => PRIORITY_SECTOR_OPTIONS.find((o) => o.key === k)?.label ?? k)
    parts.push(`Sectors (${f.priorityMatchMode === "all" ? "all of" : "any of"}): ${labels.join(", ")}`)
  }
  add("PWD type", f.pwdTypes)
  add("IP group", f.ipTribes)
  add("Indigent proof", f.indigentTypes)
  add("Athlete level", f.athleteLevels)
  add("Classification", f.studentClassifications)
  add("Honors", f.academicHonors)
  add("Gov. assistance", f.govAssistances)
  add("Income source", f.mainIncomeSources)
  add("Civil status", f.civilStatuses)
  add("Religion", f.religions)
  if (f.gwaMin !== null || f.gwaMax !== null) parts.push(`GWA ${range(f.gwaMin, f.gwaMax)}`)
  if (f.householdSizeMin !== null || f.householdSizeMax !== null) {
    parts.push(`Household ${range(f.householdSizeMin, f.householdSizeMax)}`)
  }
  const place = [f.barangay, f.municipality, f.province, f.region, f.zipCode].filter((v) => v?.trim())
  if (place.length) parts.push(`Location: ${place.join(", ")}`)
  if (f.dateRange && f.dateRange !== "all") parts.push(`Applied: ${f.dateRange}`)
  return parts
}
