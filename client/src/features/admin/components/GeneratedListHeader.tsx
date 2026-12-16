import { Download, Lock, Printer, Trash2 } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { formatWeightsSummary } from "../constants/sawWeights"
import { semesterLabel } from "../constants/schoolCycle"
import { describeCriteria } from "../utils/criteriaSummary"
import type { GeneratedListDetail } from "../types/generatedList"

export type ListExportFormat = "xlsx" | "csv" | "annex1"

interface GeneratedListHeaderProps {
  list: GeneratedListDetail
  awardedCount: number
  pendingCount: number
  busyAction: string | null
  onExport: (format: ListExportFormat) => void
  onPrint: () => void
  onFinalize: () => void
  onDelete: () => void
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })

export default function GeneratedListHeader({
  list,
  awardedCount,
  pendingCount,
  busyAction,
  onExport,
  onPrint,
  onFinalize,
  onDelete,
}: GeneratedListHeaderProps) {
  const isFinalized = list.status === "Finalized"
  const criteria = describeCriteria(list.criteriaSnapshot)
  const slots = list.program.slots

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex flex-col gap-1.5 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Generated Decision Support List
          </p>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-foreground">
            {list.program.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>SY {list.schoolYear}, {semesterLabel(list.semester)}</span>
            <Badge variant={isFinalized ? "default" : "secondary"}>
              {isFinalized && <Lock data-icon="inline-start" />}
              {list.status}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-9 px-3"
            disabled={busyAction !== null}
            onClick={onPrint}
          >
            <Printer data-icon="inline-start" />
            Print list
          </Button>
          {(["xlsx", "csv", "annex1"] as const).map((format) => (
            <Button
              key={format}
              type="button"
              variant="outline"
              size="lg"
              className="h-9 px-3"
              disabled={busyAction !== null}
              onClick={() => onExport(format)}
            >
              <Download data-icon="inline-start" />
              {format === "annex1" ? "Annex 1 (awarded)" : format.toUpperCase()}
            </Button>
          ))}

          {!isFinalized && (
            <>
              <AlertDialog>
                <AlertDialogTrigger className={buttonVariants({ size: "lg", className: "h-9 px-3.5" })} disabled={busyAction !== null}>
                  <Lock data-icon="inline-start" />
                  Finalize
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Finalize this list?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Decisions are locked and the list can no longer be deleted. {awardedCount} awarded
                      {slots ? ` of ${slots} slots` : ""}
                      {pendingCount > 0 ? `; ${pendingCount} applicant${pendingCount === 1 ? " is" : "s are"} still Pending.` : "."}
                      {" "}Awarded and Not Awarded applicants are notified by email.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={onFinalize}>Finalize list</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog>
                <AlertDialogTrigger
                  className={buttonVariants({ variant: "ghost", size: "lg", className: "h-9 px-3 text-destructive hover:text-destructive" })}
                  disabled={busyAction !== null}
                >
                  <Trash2 data-icon="inline-start" />
                  Delete
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this list?</AlertDialogTitle>
                    <AlertDialogDescription>
                      The list and its {list.entries.length} ranked entries are removed. Applications are not affected.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={onDelete} className="bg-destructive text-white hover:bg-destructive/90">
                      Delete list
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </div>
      </div>

      <Card size="sm">
        <CardContent className="grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Awarded</span>
            <span className="font-mono tabular-nums text-lg font-semibold text-foreground">
              {awardedCount}{slots ? ` / ${slots} slots` : ""}
            </span>
            <span className="text-xs text-muted-foreground">
              {list.entries.length} ranked · generated by {list.generatedBy?.name ?? list.generatedBy?.email ?? "—"} on{" "}
              {formatDate(list.generatedAt)}
              {list.finalizedAt ? ` · finalized ${formatDate(list.finalizedAt)}` : ""}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">Ranking weights (SAW)</span>
            <span className="font-mono text-xs text-foreground">{formatWeightsSummary(list.weightsSnapshot)}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">Screening criteria used</span>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline">Eligible only</Badge>
              <Badge variant="outline">Duplicate holds excluded</Badge>
              {criteria.map((c) => (
                <Badge key={c} variant="secondary" className="whitespace-normal text-left">
                  {c}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
