import { useEffect, useState } from "react"
import { GraduationCap, Save } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { apiClient } from "@/lib/axios"
import { formatWeightsSummary } from "../constants/sawWeights"
import type { CriteriaFilterPayload } from "../types/criteriaList"
import type { ScholarshipProgram } from "../types/decisionSupport"
import SaveGenerateListDialog from "./SaveGenerateListDialog"
import CycleSelect, { type CycleValue } from "./CycleSelect"

const NO_PROGRAM = "none"

interface ProgramSelectorBarProps {
  filters: CriteriaFilterPayload
  program: ScholarshipProgram | null
  onSelectProgram: (program: ScholarshipProgram | null) => void
  onManagePrograms: () => void
  cycle: CycleValue | null
  currentSchoolYear: string | null
  onCycleChange: (next: CycleValue) => void
}

export default function ProgramSelectorBar({
  filters,
  program,
  onSelectProgram,
  onManagePrograms,
  cycle,
  currentSchoolYear,
  onCycleChange,
}: ProgramSelectorBarProps) {
  const [programs, setPrograms] = useState<ScholarshipProgram[]>([])
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    apiClient
      .get("/scholarship-programs", { params: { active: "true" } })
      .then((res) => setPrograms((res as unknown as { programs: ScholarshipProgram[] }).programs))
      .catch((error) => {
        console.error("Failed to load scholarship programs", error)
        toast.error("Unable to load scholarship programs.")
      })
  }, [])

  const handleSaveDefault = async () => {
    if (!program) return
    setIsSaving(true)
    try {
      const res = (await apiClient.patch(`/scholarship-programs/${program.id}`, {
        criteria: filters,
      })) as { program: ScholarshipProgram }
      setPrograms((prev) => prev.map((p) => (p.id === res.program.id ? res.program : p)))
      onSelectProgram(res.program)
      toast.success(`Current filters saved as the default for "${res.program.name}".`)
    } catch (error) {
      console.error("Failed to save program default criteria", error)
      toast.error("Unable to save the program's default filters.")
    } finally {
      setIsSaving(false)
    }
  }

  const items = [
    { label: "No program (all eligible applicants)", value: NO_PROGRAM },
    ...programs.map((p) => ({ label: p.name, value: String(p.id) })),
  ]

  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card px-4 py-3.5">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5 min-w-0 flex-1 sm:flex-none">
          <label htmlFor="ds-program-select" className="text-xs font-medium text-muted-foreground">
            Scholarship program
          </label>
          <Select
            items={items}
            value={program ? String(program.id) : NO_PROGRAM}
            onValueChange={(val) => {
              if (!val || val === NO_PROGRAM) onSelectProgram(null)
              else onSelectProgram(programs.find((p) => String(p.id) === val) ?? null)
            }}
          >
            <SelectTrigger id="ds-program-select" className="data-[size=default]:h-10 w-full sm:min-w-[320px] text-sm">
              <SelectValue>{program?.name ?? "No program (all eligible applicants)"}</SelectValue>
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              <SelectGroup>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value} className="text-sm">
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        {cycle && currentSchoolYear && (
          <CycleSelect value={cycle} currentSchoolYear={currentSchoolYear} idPrefix="ds" onChange={onCycleChange} />
        )}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {program ? (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <Badge variant="secondary" className="font-mono">
              {program.slots ? `${program.slots} slot${program.slots === 1 ? "" : "s"}` : "Slots not set"}
            </Badge>
            <span className="font-mono">{formatWeightsSummary(program.weights)}</span>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Choosing a program loads its default filters. You can still adjust them below.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <SaveGenerateListDialog program={program} filters={filters} cycle={cycle} />
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-9 px-3.5"
            disabled={!program || isSaving}
            onClick={handleSaveDefault}
          >
            <Save data-icon="inline-start" />
            {isSaving ? "Saving..." : "Save filters as program default"}
          </Button>
          <Button type="button" variant="ghost" size="lg" className="h-9 px-3.5" onClick={onManagePrograms}>
            <GraduationCap data-icon="inline-start" />
            Manage programs
          </Button>
        </div>
      </div>
    </div>
  )
}
