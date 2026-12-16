import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { FileSpreadsheet, Search } from "lucide-react"
import { SORT_OPTIONS } from "../constants/criteriaCatalog"
import type { CriteriaSortKey } from "../types/criteriaList"

interface CriteriaExportBarProps {
  search: string
  sortBy: CriteriaSortKey
  effectiveAnnex1Count: number
  isExporting: boolean
  onSearchChange: (val: string) => void
  onSortChange: (val: CriteriaSortKey) => void
  onExportAnnex1: () => void
}

export default function CriteriaExportBar({
  search,
  sortBy,
  effectiveAnnex1Count,
  isExporting,
  onSearchChange,
  onSortChange,
  onExportAnnex1,
}: CriteriaExportBarProps) {
  const currentSortLabel =
    SORT_OPTIONS.find((s) => s.value === sortBy)?.label ?? "Name (A → Z)"

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="relative flex-1 max-w-md">
        <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by Student ID, name, course, barangay, or email..."
          className="pl-9 h-10 text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Select
          items={SORT_OPTIONS.map((opt) => ({ label: opt.label, value: opt.value }))}
          value={sortBy}
          onValueChange={(val) => {
            if (val) onSortChange(val as CriteriaSortKey)
          }}
        >
          <SelectTrigger className="data-[size=default]:h-10 min-w-[225px] text-sm">
            <SelectValue>{currentSortLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectGroup>
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-sm">
                  {opt.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                size="lg"
                disabled={isExporting || effectiveAnnex1Count === 0}
                onClick={onExportAnnex1}
                className="h-10 px-4 text-sm font-semibold"
              />
            }
          >
            <FileSpreadsheet data-icon="inline-start" />
            {isExporting
              ? "Generating Annex 1..."
              : `Export Annex 1 Excel (${effectiveAnnex1Count})`}
          </TooltipTrigger>
          <TooltipContent>
            Exports the filtered approved scholars using the official CHED/UniFAST Annex 1 (.xlsm) 22-column template.
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}
