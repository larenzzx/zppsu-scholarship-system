import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export const ELIGIBLE_TOOLTIP = "Verified and qualified; not yet a scholar."

// Stored status values stay as-is; only the displayed label changes ("Approved" -> "Eligible").
const STATUS_LABELS: Record<string, string> = {
  Pending: "Pending Review",
  Flagged: "Flagged",
  Approved: "Eligible",
  Rejected: "Rejected",
}

export const getStatusLabel = (status: string): string => STATUS_LABELS[status] ?? status

const STATUS_CLASSES: Record<string, string> = {
  Pending: "bg-secondary text-secondary-foreground border-transparent",
  Flagged: "bg-destructive/10 text-destructive border-destructive/20",
  Approved: "bg-primary/10 text-primary border-primary/20",
  Rejected: "bg-destructive/10 text-destructive border-destructive/20",
}

interface StatusBadgeProps {
  readonly status: string
  readonly className?: string
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const badgeClass = cn(STATUS_CLASSES[status], className)
  const label = getStatusLabel(status)

  if (status !== "Approved") {
    return (
      <Badge variant={status === "Pending" ? "secondary" : "outline"} className={badgeClass}>
        {label}
      </Badge>
    )
  }

  return (
    <Tooltip>
      <TooltipTrigger
        render={<Badge variant="outline" className={cn(badgeClass, "cursor-help")} />}
        aria-label={`${label}: ${ELIGIBLE_TOOLTIP}`}
      >
        {label}
      </TooltipTrigger>
      <TooltipContent>{ELIGIBLE_TOOLTIP}</TooltipContent>
    </Tooltip>
  )
}
