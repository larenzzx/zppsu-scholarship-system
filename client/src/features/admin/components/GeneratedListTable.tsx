import { Fragment, useState } from "react"
import { AlertTriangle, ChevronDown, ChevronRight } from "lucide-react"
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { SAW_WEIGHT_FIELDS } from "../constants/sawWeights"
import type { SawCriterionKey } from "../types/decisionSupport"
import type { GeneratedListEntry, ListDecision, SawCriterionBreakdown } from "../types/generatedList"

const DECISIONS: ReadonlyArray<ListDecision> = ["Pending", "Awarded", "Not Awarded"]

interface GeneratedListTableProps {
  entries: GeneratedListEntry[]
  slots: number | null
  isFinalized: boolean
  updatingId: number | null
  onDecisionChange: (entry: GeneratedListEntry, decision: ListDecision) => void
}

const formatRaw = (key: SawCriterionKey, c: SawCriterionBreakdown): string => {
  if (c.missing || c.raw === null) return "Not provided"
  if (key === "gwa") return c.raw.toFixed(2)
  if (key === "income") return `₱${Math.round(c.raw).toLocaleString("en-PH")} (bracket midpoint)`
  if (key === "sector") return `${c.raw} target sector${c.raw === 1 ? "" : "s"}`
  return `${c.raw} member${c.raw === 1 ? "" : "s"}`
}

const decisionTone = (decision: ListDecision) =>
  decision === "Awarded" ? "text-primary font-semibold" : decision === "Not Awarded" ? "text-muted-foreground" : ""

export default function GeneratedListTable({
  entries,
  slots,
  isFinalized,
  updatingId,
  onDecisionChange,
}: GeneratedListTableProps) {
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10 pl-3"><span className="sr-only">Score breakdown</span></TableHead>
          <TableHead className="text-center">Rank</TableHead>
          <TableHead className="text-center">Score</TableHead>
          <TableHead>Applicant</TableHead>
          <TableHead>College · Program · Year</TableHead>
          <TableHead className="text-center">GWA</TableHead>
          <TableHead>Monthly income</TableHead>
          <TableHead>Sectors</TableHead>
          <TableHead className="pr-4">Decision</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => {
          const row = entry.snapshot
          const withinSlots = slots !== null && entry.rank <= slots
          const isOpen = expanded.has(entry.id)
          const hasMissing = Object.values(entry.breakdown).some((c) => c.missing)
          return (
            <Fragment key={entry.id}>
              <TableRow className={cn(withinSlots && "bg-primary/5 shadow-[inset_3px_0_0_var(--color-primary)]")}>
                <TableCell className="pl-3">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-expanded={isOpen}
                    aria-controls={`breakdown-${entry.id}`}
                    aria-label={`${isOpen ? "Hide" : "Show"} score breakdown for ${row.fullName}`}
                    onClick={() => toggle(entry.id)}
                  >
                    {isOpen ? <ChevronDown /> : <ChevronRight />}
                  </Button>
                </TableCell>
                <TableCell className="text-center">
                  <div className="flex flex-col items-center">
                    <span className="font-mono tabular-nums font-semibold">{entry.rank}</span>
                    {withinSlots && <span className="text-[10px] font-medium text-primary">within slots</span>}
                  </div>
                </TableCell>
                <TableCell className="text-center font-mono tabular-nums font-semibold">{entry.score.toFixed(1)}</TableCell>
                <TableCell className="max-w-[260px]">
                  <div className="flex flex-col gap-1">
                    <span className="font-medium text-foreground whitespace-normal">{row.fullName}</span>
                    <span className="text-xs font-mono text-muted-foreground">{row.studentId}</span>
                    {entry.alreadyAwarded && (
                      <Badge variant="destructive" className="w-fit whitespace-normal text-left">
                        <AlertTriangle data-icon="inline-start" />
                        Already awarded: {entry.alreadyAwarded}
                      </Badge>
                    )}
                    {hasMissing && <Badge variant="outline" className="w-fit">Missing data (scored 0)</Badge>}
                  </div>
                </TableCell>
                <TableCell className="text-xs whitespace-normal">
                  {[row.collegeAbbr, row.courseAbbr, row.yearLevel].filter(Boolean).join(" · ")}
                </TableCell>
                <TableCell className="text-center font-mono tabular-nums">{row.previousGwaDisplay || "—"}</TableCell>
                <TableCell className="text-xs whitespace-normal max-w-[160px]">{row.monthlyIncomeBracket || "Not provided"}</TableCell>
                <TableCell className="text-xs whitespace-normal max-w-[180px]">
                  {row.priorityTags.length ? row.priorityTags.join(", ") : "—"}
                </TableCell>
                <TableCell className="pr-4">
                  <Select
                    items={DECISIONS.map((d) => ({ label: d, value: d }))}
                    value={entry.decision}
                    disabled={isFinalized || updatingId === entry.id}
                    onValueChange={(v) => v && v !== entry.decision && onDecisionChange(entry, v as ListDecision)}
                  >
                    <SelectTrigger
                      className={cn("data-[size=default]:h-9 w-[140px] text-sm", decisionTone(entry.decision))}
                      aria-label={`Decision for ${row.fullName}`}
                    >
                      <SelectValue>{entry.decision}</SelectValue>
                    </SelectTrigger>
                    <SelectContent alignItemWithTrigger={false}>
                      <SelectGroup>
                        {DECISIONS.map((d) => (
                          <SelectItem key={d} value={d} className="text-sm">
                            {d}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </TableCell>
              </TableRow>

              {isOpen && (
                <TableRow id={`breakdown-${entry.id}`} className="bg-muted/30 hover:bg-muted/30">
                  <TableCell />
                  <TableCell colSpan={8} className="py-3 pr-4">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
                      {SAW_WEIGHT_FIELDS.map((field) => {
                        const c = entry.breakdown[field.key]
                        return (
                          <div key={field.key} className="flex flex-col gap-0.5 rounded-lg border bg-background px-3 py-2">
                            <span className="text-xs font-semibold text-foreground">{field.label}</span>
                            <span className="text-xs text-muted-foreground">{formatRaw(field.key, c)}</span>
                            <span className="font-mono text-xs tabular-nums text-foreground">
                              100 × {c.weight} × {c.normalized.toFixed(3)} = {c.points.toFixed(2)} pts
                            </span>
                          </div>
                        )
                      })}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Score = sum of points = <span className="font-mono">{entry.score.toFixed(1)}</span>. Normalized values
                      are min–max within this list: cost criteria (GWA, income) favor lower values; benefit criteria
                      favor higher.
                    </p>
                  </TableCell>
                </TableRow>
              )}
            </Fragment>
          )
        })}
      </TableBody>
    </Table>
  )
}
