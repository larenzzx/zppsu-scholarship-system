import { useMemo, useState } from "react"
import axios from "axios"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { apiClient } from "@/lib/axios"
import { cn } from "@/lib/utils"
import { PRIORITY_SECTOR_OPTIONS } from "../constants/criteriaCatalog"
import { DEFAULT_SAW_WEIGHTS, SAW_WEIGHT_FIELDS } from "../constants/sawWeights"
import type { PrioritySectorKey } from "../types/criteriaList"
import type {
  SawCriterionKey,
  SawWeights,
  ScholarshipProgram,
  ScholarshipProgramInput,
} from "../types/decisionSupport"

interface ScholarshipProgramFormProps {
  open: boolean
  program: ScholarshipProgram | null
  onOpenChange: (open: boolean) => void
  onSaved: (program: ScholarshipProgram) => void
}

type WeightDraft = Record<SawCriterionKey, string>

const toPercentDraft = (weights: SawWeights): WeightDraft => ({
  gwa: String(Math.round(weights.gwa * 1000) / 10),
  income: String(Math.round(weights.income * 1000) / 10),
  sector: String(Math.round(weights.sector * 1000) / 10),
  household: String(Math.round(weights.household * 1000) / 10),
})

const FieldError = ({ id, message }: { id: string; message?: string }) =>
  message ? (
    <p id={id} className="text-xs font-medium text-destructive">
      {message}
    </p>
  ) : null

export default function ScholarshipProgramForm({
  open,
  program,
  onOpenChange,
  onSaved,
}: ScholarshipProgramFormProps) {
  // The parent remounts this form (key) each time it opens, so state starts from the program.
  const [name, setName] = useState(program?.name ?? "")
  const [sponsor, setSponsor] = useState(program?.sponsor ?? "")
  const [description, setDescription] = useState(program?.description ?? "")
  const [slots, setSlots] = useState(program?.slots ? String(program.slots) : "")
  const [sectors, setSectors] = useState<PrioritySectorKey[]>(program?.targetSectors ?? [])
  const [weights, setWeights] = useState<WeightDraft>(() =>
    toPercentDraft(program?.weights ?? DEFAULT_SAW_WEIGHTS)
  )
  const [touched, setTouched] = useState(false)
  const [serverNameError, setServerNameError] = useState<string>()
  const [isSaving, setIsSaving] = useState(false)

  const weightTotal = useMemo(
    () => SAW_WEIGHT_FIELDS.reduce((sum, f) => sum + (Number(weights[f.key]) || 0), 0),
    [weights]
  )

  const errors = useMemo(() => {
    const next: Partial<Record<"name" | "slots" | "weights", string>> = {}
    if (name.trim().length < 2) next.name = "Enter the program name (at least 2 characters)."
    if (slots.trim() && (!Number.isInteger(Number(slots)) || Number(slots) < 1)) {
      next.slots = "Slots must be a whole number of at least 1, or left blank."
    }
    const invalidWeight = SAW_WEIGHT_FIELDS.some((f) => {
      const v = Number(weights[f.key])
      return weights[f.key].trim() === "" || !Number.isFinite(v) || v < 0 || v > 100
    })
    if (invalidWeight) next.weights = "Each weight must be a number from 0 to 100."
    else if (Math.abs(weightTotal - 100) > 0.1) {
      next.weights = `Weights must add up to 100%. Current total: ${Math.round(weightTotal * 10) / 10}%.`
    }
    return next
  }, [name, slots, weights, weightTotal])

  const nameError = serverNameError ?? (touched ? errors.name : undefined)
  const hasErrors = Object.keys(errors).length > 0

  const toggleSector = (key: PrioritySectorKey) => {
    setSectors((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setTouched(true)
    if (hasErrors) return

    const body: ScholarshipProgramInput = {
      name: name.trim(),
      sponsor: sponsor.trim() || null,
      description: description.trim() || null,
      slots: slots.trim() ? Number(slots) : null,
      targetSectors: sectors,
      weights: {
        gwa: Number(weights.gwa) / 100,
        income: Number(weights.income) / 100,
        sector: Number(weights.sector) / 100,
        household: Number(weights.household) / 100,
      },
    }

    setIsSaving(true)
    try {
      const res = (program
        ? await apiClient.patch(`/scholarship-programs/${program.id}`, body)
        : await apiClient.post("/scholarship-programs", body)) as { program: ScholarshipProgram }
      toast.success(program ? `Saved "${res.program.name}".` : `Created "${res.program.name}".`)
      onSaved(res.program)
      onOpenChange(false)
    } catch (error) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      const message = axios.isAxiosError(error) ? error.response?.data?.message : undefined
      if (status === 409) setServerNameError(message ?? "A program with this name already exists.")
      else toast.error(message ?? "Failed to save the scholarship program.")
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-lg p-0 flex flex-col gap-0 overflow-hidden">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col flex-1 min-h-0">
          <SheetHeader className="p-5 pb-4 border-b border-border bg-card">
            <SheetTitle className="font-serif text-xl font-bold text-foreground">
              {program ? "Edit Scholarship Program" : "New Scholarship Program"}
            </SheetTitle>
            <SheetDescription className="text-sm leading-relaxed">
              Name the sponsor&apos;s grant, its slots and how applicants are ranked. Default
              filters are saved from the criteria builder.
            </SheetDescription>
          </SheetHeader>

          <ScrollArea className="flex-1 min-h-0 overflow-hidden">
            <div className="p-5 flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-name">Program name</Label>
                <Input
                  id="program-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    setServerNameError(undefined)
                  }}
                  onBlur={() => setTouched(true)}
                  aria-invalid={Boolean(nameError)}
                  aria-describedby={nameError ? "program-name-error" : undefined}
                  className="h-10"
                />
                <FieldError id="program-name-error" message={nameError} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1fr_8rem] gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="program-sponsor">Sponsor (optional)</Label>
                  <Input
                    id="program-sponsor"
                    value={sponsor}
                    onChange={(e) => setSponsor(e.target.value)}
                    className="h-10"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="program-slots">Slots</Label>
                  <Input
                    id="program-slots"
                    inputMode="numeric"
                    value={slots}
                    onChange={(e) => setSlots(e.target.value)}
                    aria-invalid={Boolean(touched && errors.slots)}
                    aria-describedby="program-slots-help"
                    className="h-10 font-mono"
                  />
                </div>
              </div>
              <p id="program-slots-help" className={cn("-mt-3 text-xs", touched && errors.slots ? "text-destructive font-medium" : "text-muted-foreground")}>
                {touched && errors.slots
                  ? errors.slots
                  : "Number of grantees the fund covers. The top ranks up to this number are highlighted."}
              </p>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-description">Description (optional)</Label>
                <Textarea
                  id="program-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                />
              </div>

              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm font-medium text-foreground">Target priority sectors</legend>
                <p className="text-xs text-muted-foreground">
                  The ranking counts only these sectors. Leave all unchecked to count every sector.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PRIORITY_SECTOR_OPTIONS.map((opt) => {
                    const checked = sectors.includes(opt.key)
                    return (
                      <Label
                        key={opt.key}
                        htmlFor={`program-sector-${opt.key}`}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm font-normal cursor-pointer transition-colors",
                          checked
                            ? "border-primary/40 bg-primary/5 text-foreground font-medium"
                            : "border-border bg-background text-muted-foreground hover:bg-muted/30 hover:text-foreground"
                        )}
                      >
                        <Checkbox
                          id={`program-sector-${opt.key}`}
                          checked={checked}
                          onCheckedChange={() => toggleSector(opt.key)}
                        />
                        {opt.label}
                      </Label>
                    )
                  })}
                </div>
              </fieldset>

              <fieldset
                className="flex flex-col gap-3"
                aria-describedby="program-weights-total"
              >
                <legend className="text-sm font-medium text-foreground">Ranking weights (SAW)</legend>
                <p className="-mt-1 text-xs text-muted-foreground">
                  How much each criterion counts toward the 0–100 score. The four weights must total 100%.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SAW_WEIGHT_FIELDS.map((field) => (
                    <div key={field.key} className="flex flex-col gap-1">
                      <Label htmlFor={`program-weight-${field.key}`}>{field.label} (%)</Label>
                      <Input
                        id={`program-weight-${field.key}`}
                        inputMode="decimal"
                        value={weights[field.key]}
                        onChange={(e) => setWeights((prev) => ({ ...prev, [field.key]: e.target.value }))}
                        aria-invalid={Boolean(errors.weights)}
                        className="h-10 font-mono"
                      />
                      <span className="text-[11px] text-muted-foreground leading-snug">{field.hint}</span>
                    </div>
                  ))}
                </div>
                <div
                  id="program-weights-total"
                  aria-live="polite"
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-3 py-2 text-sm",
                    errors.weights
                      ? "border-destructive/40 bg-destructive/5 text-destructive"
                      : "border-primary/30 bg-primary/5 text-foreground"
                  )}
                >
                  <span className="font-medium">
                    {errors.weights ?? "Weights add up to 100%."}
                  </span>
                  <span className="font-mono tabular-nums font-semibold">
                    {Math.round(weightTotal * 10) / 10}%
                  </span>
                </div>
              </fieldset>
            </div>
          </ScrollArea>

          <SheetFooter className="flex-row justify-end gap-2 p-4 border-t border-border bg-card">
            <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)} className="h-9 px-4">
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={isSaving || (touched && hasErrors)} className="h-9 px-5">
              {isSaving ? "Saving..." : program ? "Save changes" : "Create program"}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
