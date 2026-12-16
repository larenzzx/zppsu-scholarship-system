import { useState } from "react"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import { ListOrdered } from "lucide-react"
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
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { apiClient } from "@/lib/axios"
import {
  SEMESTER_OPTIONS,
  schoolYearOptions,
  semesterLabel,
  type CurrentCycle,
} from "../constants/schoolCycle"
import type { CriteriaFilterPayload } from "../types/criteriaList"
import type { ScholarshipProgram } from "../types/decisionSupport"
import { useCurrentCycle } from "../hooks/useCurrentCycle"
import { ALL_CYCLES, type CycleValue } from "./CycleSelect"

interface SaveGenerateListDialogProps {
  program: ScholarshipProgram | null
  filters: CriteriaFilterPayload
  cycle: CycleValue | null
}

const FALLBACK_CYCLE: CurrentCycle = { currentSchoolYear: "2026-2027", currentSemester: "1st" }

export default function SaveGenerateListDialog({ program, filters, cycle }: SaveGenerateListDialogProps) {
  const navigate = useNavigate()
  const current = useCurrentCycle() ?? FALLBACK_CYCLE
  const [open, setOpen] = useState(false)
  const [schoolYear, setSchoolYear] = useState(FALLBACK_CYCLE.currentSchoolYear)
  const [semester, setSemester] = useState(FALLBACK_CYCLE.currentSemester)
  const [error, setError] = useState<string>()
  const [isGenerating, setIsGenerating] = useState(false)

  // Start from the term shown in the builder; "All" falls back to the current term
  const handleOpen = () => {
    setSchoolYear(cycle && cycle.schoolYear !== ALL_CYCLES ? cycle.schoolYear : current.currentSchoolYear)
    setSemester(cycle && cycle.semester !== ALL_CYCLES ? cycle.semester : current.currentSemester)
    setError(undefined)
    setOpen(true)
  }

  const handleGenerate = async () => {
    if (!program) return
    setIsGenerating(true)
    setError(undefined)
    try {
      const res = (await apiClient.post("/generated-lists", {
        programId: program.id,
        schoolYear,
        semester,
        criteria: filters,
      })) as { list: { id: number; _count: { entries: number } } }
      toast.success(`Generated a ranked list of ${res.list._count.entries} applicants.`)
      setOpen(false)
      navigate(`/admin/generated-lists/${res.list.id}`)
    } catch (err) {
      const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined
      setError(message ?? "Failed to generate the list. Please try again.")
    } finally {
      setIsGenerating(false)
    }
  }

  const years = schoolYearOptions(current.currentSchoolYear)
  const title = program ? `${program.name} – SY ${schoolYear}, ${semesterLabel(semester)}` : ""

  return (
    <>
      <Button
        type="button"
        size="lg"
        className="h-9 px-3.5"
        disabled={!program}
        onClick={handleOpen}
        title={program ? undefined : "Choose a scholarship program first"}
      >
        <ListOrdered data-icon="inline-start" />
        Save &amp; Generate List
      </Button>

      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="data-[size=default]:sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Generate a ranked list</AlertDialogTitle>
            <AlertDialogDescription>
              Eligible applicants of the chosen school year and semester who match the current
              filters are ranked with SAW using this program&apos;s weights. The list is saved
              and does not change when applications are edited later.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="gen-school-year">School year</Label>
              <Select items={years.map((y) => ({ label: y, value: y }))} value={schoolYear} onValueChange={(v) => v && setSchoolYear(v)}>
                <SelectTrigger id="gen-school-year" className="data-[size=default]:h-10 w-full">
                  <SelectValue>{schoolYear}</SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>
                    {years.map((y) => (
                      <SelectItem key={y} value={y}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="gen-semester">Semester</Label>
              <Select items={[...SEMESTER_OPTIONS]} value={semester} onValueChange={(v) => v && setSemester(v)}>
                <SelectTrigger id="gen-semester" className="data-[size=default]:h-10 w-full">
                  <SelectValue>{semesterLabel(semester)}</SelectValue>
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  <SelectGroup>
                    {SEMESTER_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-1 rounded-lg border bg-muted/40 px-3 py-2.5">
            <span className="text-xs font-medium text-muted-foreground">List title</span>
            <span className="text-sm font-semibold text-foreground">{title}</span>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isGenerating}>Cancel</AlertDialogCancel>
            <Button type="button" onClick={handleGenerate} disabled={isGenerating || !program}>
              {isGenerating ? "Generating..." : "Generate list"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
