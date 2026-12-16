import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { X } from "lucide-react"
import {
  INCOME_BRACKET_OPTIONS,
  PRIORITY_SECTOR_OPTIONS,
  YEAR_LEVEL_OPTIONS,
} from "../constants/criteriaCatalog"
import type { CriteriaFilterPayload, PrioritySectorKey } from "../types/criteriaList"

type RemovableArrayField =
  | "colleges"
  | "courses"
  | "majors"
  | "yearLevels"
  | "studentClassifications"
  | "academicHonors"
  | "sexes"
  | "civilStatuses"
  | "religions"
  | "monthlyIncomeBrackets"
  | "govAssistances"
  | "mainIncomeSources"
  | "pwdTypes"
  | "ipTribes"
  | "indigentTypes"
  | "athleteLevels"

interface CriteriaActiveChipsBarProps {
  filters: CriteriaFilterPayload
  programAbbrByName: ReadonlyMap<string, string>
  onRemoveStringValue: (field: RemovableArrayField, value: string) => void
  onRemovePriority: (sector: PrioritySectorKey) => void
  onUpdate: (patch: Partial<CriteriaFilterPayload>) => void
  onResetAll: () => void
}

export default function CriteriaActiveChipsBar({
  filters,
  programAbbrByName,
  onRemoveStringValue,
  onRemovePriority,
  onUpdate,
  onResetAll,
}: CriteriaActiveChipsBarProps) {
  const chips: Array<{ id: string; label: string; onRemove: () => void }> = []

  const addArrayChips = (
    field: RemovableArrayField,
    prefix: string,
    formatLabel?: (v: string) => string
  ) => {
    filters[field].forEach((val) =>
      chips.push({
        id: `${field}-${val}`,
        label: prefix
          ? `${prefix}: ${formatLabel ? formatLabel(val) : val}`
          : formatLabel
            ? formatLabel(val)
            : val,
        onRemove: () => onRemoveStringValue(field, val),
      })
    )
  }

  addArrayChips("colleges", "College")
  addArrayChips("courses", "Program", (name) => programAbbrByName.get(name) ?? name)
  addArrayChips("majors", "Major", (m) => m.replace(/^Major in\s+/i, ""))
  addArrayChips("yearLevels", "", (yr) => YEAR_LEVEL_OPTIONS.find((y) => y.value === yr)?.label ?? yr)
  addArrayChips("sexes", "Sex")
  addArrayChips(
    "monthlyIncomeBrackets",
    "Income",
    (inc) => INCOME_BRACKET_OPTIONS.find((i) => i.value === inc)?.short ?? inc
  )

  filters.prioritySectors.forEach((sec) => {
    const label = PRIORITY_SECTOR_OPTIONS.find((p) => p.key === sec)?.label ?? sec
    chips.push({
      id: `pri-${sec}`,
      label,
      onRemove: () => onRemovePriority(sec),
    })
  })

  const formatOthersLabel = (val: string, specify: string) =>
    val === "Others" && specify.trim() ? `Others (${specify.trim()})` : val

  addArrayChips("pwdTypes", "PWD", (v) => formatOthersLabel(v, filters.pwdTypeOther))
  addArrayChips("ipTribes", "Tribe", (v) => formatOthersLabel(v, filters.ipTribeOther))
  addArrayChips("indigentTypes", "Indigent")
  addArrayChips("athleteLevels", "Competition")
  addArrayChips("studentClassifications", "Class")
  addArrayChips("academicHonors", "Honors")
  addArrayChips("govAssistances", "Gov Assist", (v) =>
    formatOthersLabel(v, filters.govAssistanceOther)
  )
  addArrayChips("mainIncomeSources", "Source", (v) =>
    formatOthersLabel(v, filters.mainIncomeSourceOther)
  )
  addArrayChips("civilStatuses", "Civil Status")
  addArrayChips("religions", "Religion", (v) => formatOthersLabel(v, filters.religionOther))

  if (filters.gwaMin !== null || filters.gwaMax !== null) {
    chips.push({
      id: "gwa-range",
      label: `GWA: ${filters.gwaMin ?? "1.00"}–${filters.gwaMax ?? "5.00"}`,
      onRemove: () => onUpdate({ gwaMin: null, gwaMax: null }),
    })
  }
  if (filters.householdSizeMin !== null || filters.householdSizeMax !== null) {
    chips.push({
      id: "hh-range",
      label: `Household: ${filters.householdSizeMin ?? "1"}–${filters.householdSizeMax ?? "99"}`,
      onRemove: () => onUpdate({ householdSizeMin: null, householdSizeMax: null }),
    })
  }
  if (filters.region) {
    chips.push({
      id: "region",
      label: `Region: ${filters.region}`,
      onRemove: () => onUpdate({ region: "", province: "", municipality: "", barangay: "" }),
    })
  }
  if (filters.province) {
    chips.push({
      id: "province",
      label: `Province: ${filters.province}`,
      onRemove: () => onUpdate({ province: "", municipality: "", barangay: "" }),
    })
  }
  if (filters.municipality) {
    chips.push({
      id: "muni",
      label: `City: ${filters.municipality}`,
      onRemove: () => onUpdate({ municipality: "", barangay: "" }),
    })
  }
  if (filters.barangay) {
    chips.push({
      id: "brgy",
      label: `Brgy: ${filters.barangay}`,
      onRemove: () => onUpdate({ barangay: "" }),
    })
  }
  if (filters.zipCode) {
    chips.push({
      id: "zip",
      label: `ZIP: ${filters.zipCode}`,
      onRemove: () => onUpdate({ zipCode: "" }),
    })
  }
  if (filters.dateRange !== "all") {
    chips.push({
      id: "date",
      label: `Range: ${filters.dateRange}`,
      onRemove: () => onUpdate({ dateRange: "all", fromDate: "", toDate: "" }),
    })
  }

  if (chips.length === 0) return null

  return (
    <div className="flex flex-col gap-3">
      <Separator />
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-mono text-muted-foreground mr-1">
          Active ({chips.length}) · Matches all selected categories:
        </span>
        {chips.map((chip) => (
          <Badge key={chip.id} variant="secondary" className="h-7 text-xs gap-1.5 pl-2.5 pr-1">
            <span>{chip.label}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label={`Remove ${chip.label}`}
              onClick={chip.onRemove}
              className="size-5 rounded-full hover:bg-muted-foreground/20"
            >
              <X />
            </Button>
          </Badge>
        ))}
        <Button
          type="button"
          variant="link"
          size="sm"
          onClick={onResetAll}
          className="h-auto p-0 ml-1 text-xs"
        >
          Clear all
        </Button>
      </div>
    </div>
  )
}
