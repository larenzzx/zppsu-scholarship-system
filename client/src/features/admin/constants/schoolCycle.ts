// Mirrors server/src/services/schoolCycle.ts
export const SEMESTER_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "1st", label: "1st Semester" },
  { value: "2nd", label: "2nd Semester" },
  { value: "Summer", label: "Summer" },
]

export const semesterLabel = (semester: string): string =>
  SEMESTER_OPTIONS.find((s) => s.value === semester)?.label ?? semester

/** The previous, current and next school year around "2026-2027". */
export const schoolYearOptions = (current: string): string[] => {
  const start = Number(current.slice(0, 4)) || new Date().getFullYear()
  // shortcut: fixed 5-year look-back; build the list from stored school years if older records are needed
  return [start - 4, start - 3, start - 2, start - 1, start, start + 1].map((y) => `${y}-${y + 1}`)
}

export interface CurrentCycle {
  currentSchoolYear: string
  currentSemester: string
}
