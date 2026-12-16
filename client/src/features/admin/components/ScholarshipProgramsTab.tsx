import { useCallback, useEffect, useState } from "react"
import { GraduationCap, Pencil, Plus } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { apiClient } from "@/lib/axios"
import { PRIORITY_SECTOR_OPTIONS } from "../constants/criteriaCatalog"
import { formatWeightsSummary } from "../constants/sawWeights"
import { countProgramCriteria } from "../utils/criteriaCount"
import type { ScholarshipProgram } from "../types/decisionSupport"
import ScholarshipProgramForm from "./ScholarshipProgramForm"

const sectorLabel = (key: string) => PRIORITY_SECTOR_OPTIONS.find((o) => o.key === key)?.label ?? key

interface ScholarshipProgramsTabProps {
  onProgramsLoaded: (programs: ScholarshipProgram[]) => void
}

export default function ScholarshipProgramsTab({ onProgramsLoaded }: ScholarshipProgramsTabProps) {
  const [programs, setPrograms] = useState<ScholarshipProgram[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ScholarshipProgram | null>(null)
  const [togglingId, setTogglingId] = useState<number | null>(null)
  const [formKey, setFormKey] = useState(0)

  const fetchPrograms = useCallback(async () => {
    try {
      const res = (await apiClient.get("/scholarship-programs")) as { programs: ScholarshipProgram[] }
      setPrograms(res.programs)
      onProgramsLoaded(res.programs)
    } catch (error) {
      console.error("Failed to load scholarship programs", error)
      toast.error("Unable to load scholarship programs.")
    } finally {
      setIsLoading(false)
    }
  }, [onProgramsLoaded])

  useEffect(() => {
    const loadInitial = async () => {
      await fetchPrograms()
    }
    loadInitial()
  }, [fetchPrograms])

  const openForm = (program: ScholarshipProgram | null) => {
    setEditing(program)
    setFormKey((k) => k + 1)
    setFormOpen(true)
  }

  const handleToggleActive = async (program: ScholarshipProgram) => {
    setTogglingId(program.id)
    try {
      await apiClient.patch(`/scholarship-programs/${program.id}`, { isActive: !program.isActive })
      toast.success(`${program.name} is now ${program.isActive ? "inactive" : "active"}.`)
      await fetchPrograms()
    } catch (error) {
      console.error("Failed to change program status", error)
      toast.error("Unable to change the program status.")
    } finally {
      setTogglingId(null)
    }
  }

  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b px-4 py-3.5">
        <CardTitle className="font-sans text-base font-semibold">Scholarship Programs</CardTitle>
        <CardDescription className="text-xs">
          Each program keeps its sponsor, slots, default filters and ranking weights, so every
          school year starts from the saved setup instead of from zero.
        </CardDescription>
        <CardAction>
          <Button type="button" size="lg" onClick={() => openForm(null)} className="h-9 px-3.5">
            <Plus data-icon="inline-start" />
            New program
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="flex flex-col gap-2 p-4" aria-busy="true">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : programs.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
            <GraduationCap className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm font-medium text-foreground">No scholarship programs yet</p>
            <p className="text-xs text-muted-foreground">Create one to name generated lists and load its default criteria.</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Program</TableHead>
                <TableHead className="text-center">Slots</TableHead>
                <TableHead>Target sectors</TableHead>
                <TableHead>Ranking weights</TableHead>
                <TableHead className="text-center">Default filters</TableHead>
                <TableHead className="text-center">Lists</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {programs.map((program) => {
                const filterCount = countProgramCriteria(program.criteria)
                return (
                  <TableRow key={program.id} className={program.isActive ? undefined : "opacity-60"}>
                    <TableCell className="pl-4 max-w-[260px]">
                      <div className="flex flex-col">
                        <span className="font-medium text-foreground whitespace-normal">{program.name}</span>
                        {program.sponsor && (
                          <span className="text-xs text-muted-foreground whitespace-normal">{program.sponsor}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-mono tabular-nums">{program.slots ?? "—"}</TableCell>
                    <TableCell className="max-w-[200px]">
                      <span className="text-xs whitespace-normal">
                        {program.targetSectors.length ? program.targetSectors.map(sectorLabel).join(", ") : "All sectors"}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <span className="text-xs font-mono whitespace-normal">{formatWeightsSummary(program.weights)}</span>
                    </TableCell>
                    <TableCell className="text-center font-mono tabular-nums text-xs">
                      {filterCount ? filterCount : "None"}
                    </TableCell>
                    <TableCell className="text-center font-mono tabular-nums">{program._count?.lists ?? 0}</TableCell>
                    <TableCell>
                      <Badge variant={program.isActive ? "secondary" : "outline"}>
                        {program.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-4">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openForm(program)}
                          aria-label={`Edit ${program.name}`}
                        >
                          <Pencil data-icon="inline-start" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={togglingId === program.id}
                          onClick={() => handleToggleActive(program)}
                        >
                          {program.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <ScholarshipProgramForm
        key={formKey}
        open={formOpen}
        program={editing}
        onOpenChange={setFormOpen}
        onSaved={() => fetchPrograms()}
      />
    </Card>
  )
}
