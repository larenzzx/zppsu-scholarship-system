import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Layers, ShieldCheck, RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  COLUMN_BUNDLES,
  CRITERIA_COLUMNS,
  CRITERIA_COLUMN_GROUPS,
  DEFAULT_SELECTED_COLUMNS,
  GROUP_OPTIONS,
} from "../constants/criteriaCatalog"
import type {
  CriteriaColumnGroupId,
  CriteriaColumnKey,
  CriteriaGroupKey,
} from "../types/criteriaList"

interface CriteriaColumnsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedColumns: ReadonlyArray<CriteriaColumnKey>
  groupBy: CriteriaGroupKey
  onChangeColumns: (cols: CriteriaColumnKey[]) => void
  onChangeGroupBy: (groupBy: CriteriaGroupKey) => void
}

export default function CriteriaColumnsSheet({
  open,
  onOpenChange,
  selectedColumns,
  groupBy,
  onChangeColumns,
  onChangeGroupBy,
}: CriteriaColumnsSheetProps) {
  const selectedSet = new Set<CriteriaColumnKey>(selectedColumns)

  const toggleColumn = (key: CriteriaColumnKey) => {
    if (selectedSet.has(key)) {
      if (selectedColumns.length <= 1) return
      onChangeColumns(selectedColumns.filter((k) => k !== key))
    } else {
      const nextSet = new Set<CriteriaColumnKey>([...selectedColumns, key])
      onChangeColumns(CRITERIA_COLUMNS.map((c) => c.key).filter((k) => nextSet.has(k)))
    }
  }

  const toggleGroup = (groupId: CriteriaColumnGroupId, selectAll: boolean) => {
    const groupKeys = CRITERIA_COLUMNS.filter((c) => c.group === groupId).map((c) => c.key)
    const nextSet = new Set<CriteriaColumnKey>(selectedColumns)
    for (const key of groupKeys) {
      if (selectAll) {
        nextSet.add(key)
      } else {
        nextSet.delete(key)
      }
    }
    if (nextSet.size === 0) {
      nextSet.add("fullName")
    }
    onChangeColumns(CRITERIA_COLUMNS.map((c) => c.key).filter((k) => nextSet.has(k)))
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg p-0 flex flex-col gap-0 overflow-hidden"
      >
        <SheetHeader className="p-5 pb-4 border-b border-border bg-card">
          <div className="flex items-center justify-between pr-8">
            <SheetTitle className="font-serif text-xl font-bold text-foreground">
              Customize List &amp; Excel Layout
            </SheetTitle>
            <Badge variant="secondary" className="font-mono text-xs">
              {selectedColumns.length} / {CRITERIA_COLUMNS.length} cols
            </Badge>
          </div>
          <SheetDescription className="text-sm leading-relaxed">
            Select any application fields to show in the preview table and include in your Custom Excel (.xlsx) or CSV download.
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 min-h-0 overflow-hidden">
          <div className="p-5 flex flex-col gap-5">
            {/* Poka-Yoke Template Safety Notice */}
            <Card size="sm" className="bg-secondary/40">
              <CardContent className="flex items-start gap-2.5">
                <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5" />
                <p className="text-xs text-foreground/90 leading-relaxed">
                  <span className="font-semibold">Annex 1 Template Protected:</span> Column checkboxes and Excel tab splitting apply{" "}
                  <span className="font-semibold">only</span> to Custom Lists (.xlsx / .csv). The official CHED/UniFAST Annex 1 (.xlsm) keeps its fixed 22-column format untouched.
                </p>
              </CardContent>
            </Card>

            {/* Excel Sheet Organization using shadcn RadioGroup */}
            <div className="flex flex-col gap-3">
              <Label className="text-sm font-semibold text-foreground gap-2">
                <Layers className="size-4 text-primary" />
                Excel Sheet Organization (.xlsx)
              </Label>
              <RadioGroup
                value={groupBy}
                onValueChange={(val) => {
                  if (
                    val === "none" ||
                    val === "college" ||
                    val === "course" ||
                    val === "yearLevel" ||
                    val === "sex"
                  ) {
                    onChangeGroupBy(val)
                  }
                }}
                className="flex flex-col gap-2"
              >
                {GROUP_OPTIONS.map((opt) => {
                  const active = groupBy === opt.value
                  const itemId = `group-opt-${opt.value}`
                  return (
                    <Label
                      key={opt.value}
                      htmlFor={itemId}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 cursor-pointer transition-colors",
                        active
                          ? "border-primary bg-primary/5"
                          : "border-border bg-background hover:bg-muted/40"
                      )}
                    >
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={cn(
                            "text-sm font-medium",
                            active ? "text-primary" : "text-foreground"
                          )}
                        >
                          {opt.label}
                        </span>
                        <span className="text-xs font-normal text-muted-foreground">{opt.hint}</span>
                      </div>
                      <RadioGroupItem id={itemId} value={opt.value} />
                    </Label>
                  )
                })}
              </RadioGroup>
            </div>

            <Separator />

            {/* 1-Click Column Bundles */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold text-foreground">Quick Column Sets</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onChangeColumns([...DEFAULT_SELECTED_COLUMNS])}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw data-icon="inline-start" />
                  Default
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {COLUMN_BUNDLES.map((bundle) => (
                  <Button
                    key={bundle.id}
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={() => onChangeColumns([...bundle.columns])}
                    className="h-9 px-3 text-xs"
                  >
                    {bundle.label}
                  </Button>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="default"
                  onClick={() => onChangeColumns(CRITERIA_COLUMNS.map((c) => c.key))}
                  className="h-9 px-3 text-xs"
                >
                  All Fields ({CRITERIA_COLUMNS.length})
                </Button>
              </div>
            </div>

            <Separator />

            {/* 5 Cognitive Chunks of Checkable Application Fields */}
            <div className="flex flex-col gap-5">
              {CRITERIA_COLUMN_GROUPS.map((group) => {
                const cols = CRITERIA_COLUMNS.filter((c) => c.group === group.id)
                const checkedCount = cols.filter((c) => selectedSet.has(c.key)).length
                const allChecked = checkedCount === cols.length

                return (
                  <div key={group.id} className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Label className="text-sm font-semibold text-foreground">
                          {group.label}
                        </Label>
                        <Badge variant="outline" className="font-mono text-xs">
                          {checkedCount}/{cols.length}
                        </Badge>
                      </div>
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        onClick={() => toggleGroup(group.id, !allChecked)}
                        className="h-auto p-0 text-xs"
                      >
                        {allChecked ? "Clear section" : "Select all"}
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {cols.map((col) => {
                        const isChecked = selectedSet.has(col.key)
                        const colId = `col-check-${col.key}`
                        return (
                          <Label
                            key={col.key}
                            htmlFor={colId}
                            className={cn(
                              "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm font-normal cursor-pointer transition-colors",
                              isChecked
                                ? "border-primary/40 bg-primary/5 text-foreground font-medium"
                                : "border-border bg-background text-muted-foreground hover:bg-muted/30 hover:text-foreground"
                            )}
                          >
                            <Checkbox
                              id={colId}
                              checked={isChecked}
                              onCheckedChange={() => toggleColumn(col.key)}
                            />
                            <span className="truncate">{col.label}</span>
                          </Label>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </ScrollArea>

        <SheetFooter className="p-4 border-t border-border bg-card flex-row items-center justify-between">
          <Badge variant="secondary" className="font-mono text-xs">
            {selectedColumns.length} columns active
          </Badge>
          <Button type="button" size="lg" onClick={() => onOpenChange(false)} className="h-9 px-5">
            Done
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
