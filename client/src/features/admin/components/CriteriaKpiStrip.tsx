import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Users, CheckSquare, FileSpreadsheet, ShieldAlert } from "lucide-react"
import type { CriteriaListSummary } from "../types/criteriaList"

interface CriteriaKpiStripProps {
  summary: CriteriaListSummary
  selectedCount: number
  selectedAnnex1Count: number
  isLoading: boolean
  onInspectFlags: () => void
}

export default function CriteriaKpiStrip({
  summary,
  selectedCount,
  selectedAnnex1Count,
  isLoading,
  onInspectFlags,
}: CriteriaKpiStripProps) {
  const hasCustomSelection = selectedCount > 0 && selectedCount < summary.matchingCount
  const effectiveExportCount = selectedCount > 0 ? selectedCount : summary.matchingCount
  const effectiveAnnex1Count = selectedCount > 0 ? selectedAnnex1Count : summary.annex1EligibleCount

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Matching Eligible Applicants */}
      <Card>
        <CardHeader className="pb-1">
          <CardDescription className="text-xs font-mono uppercase tracking-wider">
            Eligible Applicants
          </CardDescription>
          <CardAction>
            <div className="size-9 rounded-lg bg-muted flex items-center justify-center text-primary">
              <Users className="size-4" />
            </div>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            {isLoading ? (
              <Skeleton className="h-9 w-16" />
            ) : (
              <span className="text-3xl font-sans font-bold tabular-nums text-foreground">
                {summary.matchingCount}
              </span>
            )}
            <Badge variant="secondary" className="font-mono text-xs">
              of {summary.totalPool} approved
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Approved scholars matching active criteria
          </p>
        </CardContent>
      </Card>

      {/* Ready for Custom Download */}
      <Card>
        <CardHeader className="pb-1">
          <CardDescription className="text-xs font-mono uppercase tracking-wider">
            Ready to Download
          </CardDescription>
          <CardAction>
            <div className="size-9 rounded-lg bg-muted flex items-center justify-center text-primary">
              <CheckSquare className="size-4" />
            </div>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            {isLoading ? (
              <Skeleton className="h-9 w-16" />
            ) : (
              <span className="text-3xl font-sans font-bold tabular-nums text-primary">
                {effectiveExportCount}
              </span>
            )}
            <Badge variant="secondary" className="font-mono text-xs">
              {hasCustomSelection ? "Manual subset" : "All matched"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {hasCustomSelection
              ? `${selectedCount} individually checked rows`
              : "Included in Custom .xlsx / .csv list"}
          </p>
        </CardContent>
      </Card>

      {/* Official Annex 1 Ready */}
      <Card>
        <CardHeader className="pb-1">
          <CardDescription className="text-xs font-mono uppercase tracking-wider">
            Official Annex 1
          </CardDescription>
          <CardAction>
            <div className="size-9 rounded-lg bg-muted flex items-center justify-center text-primary">
              <FileSpreadsheet className="size-4" />
            </div>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            {isLoading ? (
              <Skeleton className="h-9 w-16" />
            ) : (
              <span className="text-3xl font-sans font-bold tabular-nums text-foreground">
                {effectiveAnnex1Count}
              </span>
            )}
            <Badge variant="outline" className="font-mono text-xs">
              Fixed 22 cols
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Protected CHED/UniFAST .xlsm rows
          </p>
        </CardContent>
      </Card>

      {/* Duplicate Screening Status */}
      <Card>
        <CardHeader className="pb-1">
          <CardDescription className="text-xs font-mono uppercase tracking-wider">
            Duplicate Holds
          </CardDescription>
          <CardAction>
            <div className="size-9 rounded-lg bg-muted flex items-center justify-center text-primary">
              <ShieldAlert className="size-4" />
            </div>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            {isLoading ? (
              <Skeleton className="h-9 w-16" />
            ) : (
              <span className="text-3xl font-sans font-bold tabular-nums text-foreground">
                {summary.flaggedInPoolCount}
              </span>
            )}
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={onInspectFlags}
              className="h-auto p-0 text-xs"
            >
              Open Step 1
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            {summary.flaggedInPoolCount === 0
              ? "No applicants on duplicate hold"
              : "Automatically excluded from export"}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
