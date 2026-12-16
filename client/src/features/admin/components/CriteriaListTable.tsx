import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { ChevronLeft, ChevronRight, ExternalLink, RotateCcw, Users } from "lucide-react"
import { cn } from "@/lib/utils"
import { CRITERIA_COLUMNS } from "../constants/criteriaCatalog"
import type {
  CriteriaApplicantRow,
  CriteriaColumnKey,
  CriteriaColumnMeta,
} from "../types/criteriaList"

interface CriteriaListTableProps {
  rows: ReadonlyArray<CriteriaApplicantRow>
  selectedColumns: ReadonlyArray<CriteriaColumnKey>
  highlightedColumns?: ReadonlySet<CriteriaColumnKey>
  selectedIds: ReadonlySet<number>
  isLoading: boolean
  isRefreshing?: boolean
  onToggleRow: (id: number) => void
  onToggleAllRows: () => void
  onResetFilters: () => void
}

const COLUMN_MAP = new Map<CriteriaColumnKey, CriteriaColumnMeta>(
  CRITERIA_COLUMNS.map((c) => [c.key, c])
)

const LEFT_PINNED_CLASSES: Partial<Record<CriteriaColumnKey, string>> = {
  studentId: "w-[116px] min-w-[116px] max-w-[116px] px-3 lg:sticky lg:left-[88px]",
  fullName: "w-[224px] min-w-[224px] max-w-[224px] px-3 lg:sticky lg:left-[204px]",
}

const renderCellValue = (row: CriteriaApplicantRow, col: CriteriaColumnMeta) => {
  switch (col.key) {
    case "fullName":
      return (
        <div className="flex flex-col max-w-[200px] leading-snug">
          <span className="font-medium text-foreground truncate" title={row.fullName}>
            {row.fullName}
          </span>
          <span className="text-[11px] font-mono text-muted-foreground/85 truncate">
            {row.referenceNumber}
          </span>
        </div>
      )
    case "collegeAbbr":
      return (
        <Tooltip>
          <TooltipTrigger
            render={<Badge variant="outline" className="font-mono text-xs cursor-default" />}
          >
            {row.collegeAbbr || "—"}
          </TooltipTrigger>
          <TooltipContent>{row.college}</TooltipContent>
        </Tooltip>
      )
    case "courseAbbr":
      return (
        <Tooltip>
          <TooltipTrigger
            render={<Badge variant="secondary" className="font-mono text-xs cursor-default" />}
          >
            {row.courseAbbr || "—"}
          </TooltipTrigger>
          <TooltipContent>{row.course}</TooltipContent>
        </Tooltip>
      )
    case "priorityTags":
      return row.priorityTags.length > 0 ? (
        <div className="flex flex-wrap gap-1 max-w-[210px]">
          {row.priorityTags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-[11px] font-medium px-2 py-0.5">
              {tag}
            </Badge>
          ))}
        </div>
      ) : (
        <span className="text-sm text-muted-foreground">None</span>
      )
    case "status":
      return (
        <Badge variant="secondary" className="text-xs font-medium">
          {row.status}
        </Badge>
      )
    case "pwdStatus":
      return row.isPwd ? (row.pwdType ? `Yes (${row.pwdType})` : "Yes") : "No"
    case "soloParentStatus":
      return row.isSoloParent ? "Yes" : "No"
    case "ipStatus":
      return row.isIp ? (row.ipTribe ? `Yes (${row.ipTribe})` : "Yes") : "No"
    case "indigentStatus":
      return row.isIndigent
        ? row.indigentVerificationType
          ? `Yes (${row.indigentVerificationType})`
          : "Yes"
        : "No"
    case "athleteArtistStatus":
      return row.isAthleteArtist
        ? [row.athleteType, row.athleteHighestCompetition].filter(Boolean).join(" · ") || "Yes"
        : "No"
    case "major": {
      const cleanMajor = row.major ? row.major.replace(/^Major in\s+/i, "") : ""
      return cleanMajor ? (
        <span className="block max-w-[220px] truncate" title={cleanMajor}>
          {cleanMajor}
        </span>
      ) : (
        "—"
      )
    }
    case "mobileNumber":
      return row.mobileNumber ? `0${row.mobileNumber}` : "—"
    case "previousGwa":
      return row.previousGwaDisplay
    case "createdAt":
      return row.createdAt.slice(0, 10)
    default: {
      const value = row[col.key as keyof CriteriaApplicantRow]
      if (value === null || value === undefined || value === "") return "—"
      return String(value)
    }
  }
}

export default function CriteriaListTable({
  rows,
  selectedColumns,
  highlightedColumns,
  selectedIds,
  isLoading,
  isRefreshing = false,
  onToggleRow,
  onToggleAllRows,
  onResetFilters,
}: CriteriaListTableProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const [scrollState, setScrollState] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  })

  const columns = selectedColumns
    .map((key) => COLUMN_MAP.get(key))
    .filter((c): c is CriteriaColumnMeta => c !== undefined)

  const allSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r.id))
  const hasHorizontalOverflow = scrollState.canScrollLeft || scrollState.canScrollRight

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return

    const updateScrollState = () => {
      const canScrollLeft = el.scrollLeft > 2
      const canScrollRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
      setScrollState((prev) =>
        prev.canScrollLeft === canScrollLeft && prev.canScrollRight === canScrollRight
          ? prev
          : { canScrollLeft, canScrollRight }
      )
    }

    updateScrollState()
    el.addEventListener("scroll", updateScrollState, { passive: true })
    const observer = new ResizeObserver(updateScrollState)
    observer.observe(el)
    if (el.firstElementChild) observer.observe(el.firstElementChild)

    return () => {
      el.removeEventListener("scroll", updateScrollState)
      observer.disconnect()
    }
  }, [columns.length, rows.length])

  const nudgeScroll = (direction: "left" | "right") => {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({
      left: direction === "left" ? -260 : 260,
      behavior: "smooth",
    })
  }

  if (isLoading) {
    return (
      <div className="p-6 flex flex-col gap-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-11 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div
        className={cn(
          "py-16 px-6 flex flex-col items-center justify-center text-center gap-4 transition-opacity duration-150",
          isRefreshing && "opacity-60"
        )}
      >
        <div className="size-12 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
          <Users className="size-5" />
        </div>
        <div className="flex flex-col gap-1.5 max-w-md">
          <h3 className="text-base font-sans font-semibold text-foreground">
            No approved scholars match this criteria combination
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Try removing one of the active filter chips above, switching Priority Sectors to &ldquo;Match ANY&rdquo;, or resetting your criteria to view all approved scholars.
          </p>
        </div>
        <Button type="button" variant="outline" size="lg" onClick={onResetFilters} className="h-9 px-4">
          <RotateCcw data-icon="inline-start" />
          Reset All Criteria
        </Button>
      </div>
    )
  }

  const leftPinnedDivider = scrollState.canScrollLeft
    ? "lg:border-r lg:border-border/90 lg:after:content-[''] lg:after:pointer-events-none lg:after:absolute lg:after:inset-y-0 lg:after:-right-4 lg:after:w-4 lg:after:bg-gradient-to-r lg:after:from-foreground/[0.06] lg:after:to-transparent"
    : ""

  const rightPinnedDivider = scrollState.canScrollRight
    ? "border-l border-border/90 before:content-[''] before:pointer-events-none before:absolute before:inset-y-0 before:-left-4 before:w-4 before:bg-gradient-to-l before:from-foreground/[0.06] before:to-transparent"
    : ""

  const activeCriteriaColCount = highlightedColumns?.size ?? 0

  return (
    <div className="flex flex-col">
      {hasHorizontalOverflow && (
        <div className="flex items-center justify-between gap-2 px-4 py-1.5 bg-background border-b border-border/70 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="inline-block size-1.5 rounded-full bg-primary" aria-hidden="true" />
            <span>
              {activeCriteriaColCount > 0
                ? `${activeCriteriaColCount} criteria column${activeCriteriaColCount === 1 ? "" : "s"} active · `
                : ""}
              Identity &amp; View stay pinned while you scroll
            </span>
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              disabled={!scrollState.canScrollLeft}
              onClick={() => nudgeScroll("left")}
              aria-label="Scroll columns left"
              className="size-6 bg-card"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              disabled={!scrollState.canScrollRight}
              onClick={() => nudgeScroll("right")}
              aria-label="Scroll columns right"
              className="size-6 bg-card"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}

      <div
        ref={scrollRef}
        className={cn(
          "table-scrollbar relative w-full overflow-auto max-h-[580px] transition-opacity duration-150",
          isRefreshing && "opacity-65"
        )}
      >
        <table
          data-slot="table"
          className="w-full caption-bottom text-sm border-separate border-spacing-0"
        >
          <TableHeader>
            <TableRow className="hover:bg-transparent border-0">
              <TableHead className="sticky top-0 z-20 lg:z-30 lg:left-0 w-[44px] min-w-[44px] max-w-[44px] pl-4 pr-2 py-3 bg-background border-b border-border">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={onToggleAllRows}
                  aria-label={allSelected ? "Deselect all visible rows" : "Select all visible rows"}
                  className="border-muted-foreground/45 bg-card"
                />
              </TableHead>
              <TableHead className="sticky top-0 z-20 lg:z-30 lg:left-[44px] w-[44px] min-w-[44px] max-w-[44px] px-2 py-3 text-center font-mono text-[11px] font-semibold text-muted-foreground bg-background border-b border-border">
                #
              </TableHead>
              {columns.map((col) => {
                const isCriteriaCol = highlightedColumns?.has(col.key) ?? false
                const pinnedClass = LEFT_PINNED_CLASSES[col.key]
                const isLastLeftPinned = col.key === "fullName"
                return (
                  <TableHead
                    key={col.key}
                    className={cn(
                      "sticky top-0 py-3 px-3.5 text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap bg-background border-b border-border",
                      pinnedClass ? cn(pinnedClass, "z-20 lg:z-30") : "z-20",
                      isLastLeftPinned && leftPinnedDivider,
                      isCriteriaCol ? "text-foreground" : "text-muted-foreground",
                      col.align === "center" && "text-center",
                      col.align === "right" && "text-right"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5",
                        col.align === "center" && "justify-center",
                        col.align === "right" && "justify-end"
                      )}
                    >
                      {isCriteriaCol && (
                        <span
                          className="size-1.5 rounded-full bg-primary shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      {col.label}
                    </span>
                  </TableHead>
                )
              })}
              <TableHead
                className={cn(
                  "sticky top-0 right-0 z-30 w-[98px] min-w-[98px] py-3 pl-3 pr-4 text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap bg-background border-b border-border",
                  rightPinnedDivider
                )}
              >
                Profile
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {rows.map((row, idx) => {
              const isChecked = selectedIds.has(row.id)
              const rowSurface = isChecked
                ? "bg-secondary group-hover:bg-secondary"
                : "bg-card group-hover:bg-background"

              return (
                <TableRow
                  key={row.id}
                  className={cn(
                    "group border-0 transition-colors",
                    isChecked ? "bg-secondary hover:bg-secondary" : "bg-card hover:bg-background"
                  )}
                >
                  <TableCell
                    className={cn(
                      "w-[44px] min-w-[44px] max-w-[44px] pl-4 pr-2 py-3.5 border-b border-border/60 group-last:border-b-0 transition-colors lg:sticky lg:left-0 lg:z-10",
                      rowSurface
                    )}
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={() => onToggleRow(row.id)}
                      aria-label={`Select ${row.fullName}`}
                      className="border-muted-foreground/45 bg-card"
                    />
                  </TableCell>
                  <TableCell
                    className={cn(
                      "w-[44px] min-w-[44px] max-w-[44px] px-2 py-3.5 text-center font-mono text-xs text-muted-foreground tabular-nums border-b border-border/60 group-last:border-b-0 transition-colors lg:sticky lg:left-[44px] lg:z-10",
                      rowSurface
                    )}
                  >
                    {idx + 1}
                  </TableCell>
                  {columns.map((col) => {
                    const pinnedClass = LEFT_PINNED_CLASSES[col.key]
                    const isLastLeftPinned = col.key === "fullName"
                    return (
                      <TableCell
                        key={col.key}
                        className={cn(
                          "py-3.5 px-3.5 text-sm text-foreground whitespace-nowrap border-b border-border/60 group-last:border-b-0 transition-colors",
                          pinnedClass && cn(pinnedClass, "lg:z-10", rowSurface),
                          isLastLeftPinned && leftPinnedDivider,
                          col.mono && "font-mono tabular-nums",
                          col.align === "center" && "text-center",
                          col.align === "right" && "text-right"
                        )}
                      >
                        {renderCellValue(row, col)}
                      </TableCell>
                    )
                  })}
                  <TableCell
                    className={cn(
                      "sticky right-0 z-10 w-[98px] min-w-[98px] py-3.5 pl-3 pr-4 text-right border-b border-border/60 group-last:border-b-0 transition-colors",
                      rowSurface,
                      rightPinnedDivider
                    )}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      nativeButton={false}
                      render={<Link to={`/admin/applications/${row.referenceNumber || row.id}`} />}
                      className="h-8 px-3 text-xs bg-card border-border/90 text-foreground hover:border-primary/40 hover:text-primary hover:bg-card transition-colors"
                    >
                      View
                      <ExternalLink data-icon="inline-end" />
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </table>
      </div>
    </div>
  )
}
