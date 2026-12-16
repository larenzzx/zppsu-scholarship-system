import { useEffect, useRef, useState } from "react"
import { Link } from "react-router-dom"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import type { FlaggedApplicationRecord } from "../types/decisionSupport"
import MatchConfidenceBadge from "./MatchConfidenceBadge"

interface MasterlistFlaggedTableProps {
  flags: ReadonlyArray<FlaggedApplicationRecord>
}

const FLAGS_PER_PAGE = 8

export default function MasterlistFlaggedTable({ flags }: MasterlistFlaggedTableProps) {
  const [page, setPage] = useState(1)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const [scrollState, setScrollState] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  })

  const totalPages = Math.max(1, Math.ceil(flags.length / FLAGS_PER_PAGE))
  const safePage = Math.min(page, totalPages)
  const visibleFlags = flags.slice(
    (safePage - 1) * FLAGS_PER_PAGE,
    safePage * FLAGS_PER_PAGE
  )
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
  }, [visibleFlags.length])

  const nudgeScroll = (direction: "left" | "right") => {
    scrollRef.current?.scrollBy({
      left: direction === "left" ? -240 : 240,
      behavior: "smooth",
    })
  }

  const leftPinnedDivider = scrollState.canScrollLeft
    ? "border-r border-border/90 after:content-[''] after:pointer-events-none after:absolute after:inset-y-0 after:-right-4 after:w-4 after:bg-gradient-to-r after:from-foreground/[0.06] after:to-transparent"
    : ""

  const rightPinnedDivider = scrollState.canScrollRight
    ? "border-l border-border/90 before:content-[''] before:pointer-events-none before:absolute before:inset-y-0 before:-left-4 before:w-4 before:bg-gradient-to-l before:from-foreground/[0.06] before:to-transparent"
    : ""

  const startIndex = (safePage - 1) * FLAGS_PER_PAGE + 1
  const endIndex = Math.min(safePage * FLAGS_PER_PAGE, flags.length)

  return (
    <div className="flex flex-col flex-1">
      {hasHorizontalOverflow && (
        <div className="flex items-center justify-between gap-2 px-5 py-1.5 bg-background border-b border-border/70 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="inline-block size-1.5 rounded-full bg-destructive" aria-hidden="true" />
            <span>Applicant &amp; View stay pinned while you scroll</span>
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              disabled={!scrollState.canScrollLeft}
              onClick={() => nudgeScroll("left")}
              aria-label="Scroll flagged columns left"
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
              aria-label="Scroll flagged columns right"
              className="size-6 bg-card"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}

      <div
        ref={scrollRef}
        className="table-scrollbar relative w-full overflow-auto max-h-[540px]"
      >
        <table className="w-full caption-bottom text-sm border-separate border-spacing-0">
          <TableHeader>
            <TableRow className="hover:bg-transparent border-0">
              <TableHead
                className={cn(
                  "sticky top-0 left-0 z-30 w-[210px] min-w-[210px] max-w-[210px] pl-5 pr-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap bg-background border-b border-border",
                  leftPinnedDivider
                )}
              >
                Applicant
              </TableHead>
              <TableHead className="sticky top-0 z-20 px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap bg-background border-b border-border">
                Match Reason
              </TableHead>
              <TableHead className="sticky top-0 z-20 px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap bg-background border-b border-border">
                Award / List Reference
              </TableHead>
              <TableHead className="sticky top-0 z-20 px-3.5 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap bg-background border-b border-border">
                Date Flagged
              </TableHead>
              <TableHead
                className={cn(
                  "sticky top-0 right-0 z-30 w-[98px] min-w-[98px] pl-3 pr-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap bg-background border-b border-border",
                  rightPinnedDivider
                )}
              >
                Review
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {visibleFlags.map((flag) => {
              const fullName = `${flag.application.givenName} ${flag.application.lastName}`.trim()
              const referenceText =
                flag.officialRecord.listReference || flag.officialRecord.scholarshipProgram
              return (
                <TableRow
                  key={flag.id}
                  className="group bg-card hover:bg-background transition-colors border-0"
                >
                  <TableCell
                    className={cn(
                      "sticky left-0 z-10 w-[210px] min-w-[210px] max-w-[210px] pl-5 pr-3 py-3.5 border-b border-border/60 group-last:border-b-0 bg-card group-hover:bg-background transition-colors",
                      leftPinnedDivider
                    )}
                  >
                    <div className="flex flex-col max-w-[186px] leading-snug">
                      <span className="font-medium text-foreground truncate" title={fullName}>
                        {fullName}
                      </span>
                      <span className="text-[11px] font-mono text-muted-foreground/85 truncate">
                        {flag.application.referenceNumber}
                      </span>
                    </div>
                  </TableCell>

                  <TableCell className="px-3.5 py-3.5 whitespace-nowrap border-b border-border/60 group-last:border-b-0">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                      <span
                        className="size-1.5 rounded-full bg-destructive shrink-0"
                        aria-hidden="true"
                      />
                      <MatchConfidenceBadge reason={flag.matchReason} />
                    </span>
                  </TableCell>

                  <TableCell className="px-3.5 py-3.5 text-muted-foreground text-xs font-mono whitespace-nowrap border-b border-border/60 group-last:border-b-0">
                    {referenceText}
                  </TableCell>

                  <TableCell className="px-3.5 py-3.5 text-muted-foreground text-xs font-mono tabular-nums whitespace-nowrap border-b border-border/60 group-last:border-b-0">
                    {new Date(flag.dateFlagged).toLocaleDateString()}
                  </TableCell>

                  <TableCell
                    className={cn(
                      "sticky right-0 z-10 w-[98px] min-w-[98px] pl-3 pr-5 py-3.5 text-right border-b border-border/60 group-last:border-b-0 bg-card group-hover:bg-background transition-colors",
                      rightPinnedDivider
                    )}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      nativeButton={false}
                      render={
                        <Link
                          to={`/admin/applications/${flag.application.referenceNumber || flag.application.id}`}
                        />
                      }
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

      <div className="px-5 py-3 border-t border-border bg-background flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="font-mono tabular-nums">
          Showing {startIndex}–{endIndex} of {flags.length} duplicate hold
          {flags.length === 1 ? "" : "s"}
        </span>
        {flags.length > FLAGS_PER_PAGE && (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 px-2 text-xs bg-card"
            >
              <ChevronLeft className="size-3.5" />
              Prev
            </Button>
            <span className="font-mono tabular-nums px-1">
              {safePage} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 px-2 text-xs bg-card"
            >
              Next
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
