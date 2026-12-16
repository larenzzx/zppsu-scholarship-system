import { useState } from "react"
import { CalendarDays, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { apiClient } from "@/lib/axios"
import { CycleField } from "./CycleSelect"
import { SEMESTER_OPTIONS, schoolYearOptions, semesterLabel, type CurrentCycle } from "../constants/schoolCycle"
import { setCachedCurrentCycle, useCurrentCycle } from "../hooks/useCurrentCycle"

const describe = (c: CurrentCycle) => `SY ${c.currentSchoolYear} · ${semesterLabel(c.currentSemester)}`

/** Dashboard header: the term new applications are filed under, and the dialog that changes it. */
export default function CurrentCycleCard() {
  const loaded = useCurrentCycle()
  const [cycle, setCycle] = useState<CurrentCycle | null>(null)
  const [draft, setDraft] = useState<CurrentCycle | null>(null)
  const [saving, setSaving] = useState(false)
  const current = cycle ?? loaded // the saved term wins over the one loaded at page open
  const isAdmin = localStorage.getItem("userRole")?.toLowerCase() === "admin" // staff see the term but can't change it

  if (!current) return null

  const save = async () => {
    if (!draft) return
    setSaving(true)
    try {
      const res = (await apiClient.put("/system/settings", draft)) as unknown as CurrentCycle
      const next = { currentSchoolYear: res.currentSchoolYear, currentSemester: res.currentSemester }
      setCachedCurrentCycle(next)
      setCycle(next)
      setDraft(null)
      toast.success("Current term updated", { description: `New applications are now filed under ${describe(next)}.` })
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message
      toast.error("Could not change the term", { description: message ?? "Please try again." })
    } finally {
      setSaving(false)
    }
  }

  const years = schoolYearOptions(current.currentSchoolYear).map((y) => ({ label: `SY ${y}`, value: y }))
  const unchanged =
    draft?.currentSchoolYear === current.currentSchoolYear && draft?.currentSemester === current.currentSemester

  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-2.5 shadow-sm">
      <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden />
      <div className="flex flex-col">
        <span className="text-xs font-medium text-muted-foreground">Current term</span>
        <span className="text-sm font-semibold text-foreground">{describe(current)}</span>
      </div>
      {isAdmin && (
        <Button variant="outline" size="sm" className="ml-1" onClick={() => setDraft(current)}>
          Change
        </Button>
      )}

      <AlertDialog open={draft !== null} onOpenChange={(open) => !open && !saving && setDraft(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change the current term</AlertDialogTitle>
            <AlertDialogDescription>
              New applications are filed under this term, and Applications and Decision Support open on it. Existing
              applications and lists keep their own term.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {draft && (
            <div className="flex flex-wrap gap-3">
              <CycleField
                id="current-term-school-year"
                label="School year"
                value={draft.currentSchoolYear}
                options={years}
                onChange={(currentSchoolYear) => setDraft({ ...draft, currentSchoolYear })}
              />
              <CycleField
                id="current-term-semester"
                label="Semester"
                value={draft.currentSemester}
                options={[...SEMESTER_OPTIONS]}
                onChange={(currentSemester) => setDraft({ ...draft, currentSemester })}
              />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancel</AlertDialogCancel>
            <Button onClick={save} disabled={saving || unchanged}>
              {saving && <Loader2 className="animate-spin" data-icon="inline-start" />}
              Save term
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
