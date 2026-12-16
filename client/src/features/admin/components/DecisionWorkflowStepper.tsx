import { useRef } from "react"
import { Badge } from "@/components/ui/badge"
import {
  ShieldAlert,
  ShieldCheck,
  ListFilter,
  ChevronRight,
  CheckCircle2,
  GraduationCap,
} from "lucide-react"
import { cn } from "@/lib/utils"

export type DecisionStageId = "cross-reference" | "scholarship-programs" | "criteria-builder"

interface DecisionWorkflowStepperProps {
  activeStage: DecisionStageId
  onStageChange: (stage: DecisionStageId) => void
  uploadsCount: number
  flagsCount: number
  programsCount: number | null
  matchingCount: number
  annex1EligibleCount: number
  activeCriteriaCount: number
  isInitialLoading: boolean
}

export default function DecisionWorkflowStepper({
  activeStage,
  onStageChange,
  uploadsCount,
  flagsCount,
  programsCount,
  matchingCount,
  annex1EligibleCount,
  activeCriteriaCount,
  isInitialLoading,
}: DecisionWorkflowStepperProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const stages: ReadonlyArray<{
    id: DecisionStageId
    step: string
    title: string
    subtitle: string
    icon: typeof ShieldAlert
    statusText: string
    statusTone: "destructive" | "secondary" | "outline"
    completed: boolean
  }> = [
    {
      id: "cross-reference",
      step: "Step 1",
      title: "Screen Duplicates",
      subtitle:
        "Upload official TES, CHED, or UniFAST grantee lists to flag and hold existing beneficiaries out of generated lists.",
      icon: flagsCount > 0 ? ShieldAlert : ShieldCheck,
      statusText: isInitialLoading
        ? "Loading..."
        : flagsCount > 0
          ? `${flagsCount} flagged hold${flagsCount === 1 ? "" : "s"}`
          : uploadsCount > 0
            ? `Clear · ${uploadsCount} list${uploadsCount === 1 ? "" : "s"}`
            : "No lists uploaded",
      statusTone: flagsCount > 0 ? "destructive" : uploadsCount > 0 ? "secondary" : "outline",
      completed: uploadsCount > 0 && flagsCount === 0,
    },
    {
      id: "scholarship-programs",
      step: "Step 2",
      title: "Scholarship Programs",
      subtitle:
        "Set up each sponsor's grant: slots, target sectors, default filters and ranking weights.",
      icon: GraduationCap,
      statusText:
        isInitialLoading || programsCount === null
          ? "Loading..."
          : `${programsCount} active program${programsCount === 1 ? "" : "s"}`,
      statusTone: programsCount ? "secondary" : "outline",
      completed: Boolean(programsCount),
    },
    {
      id: "criteria-builder",
      step: "Step 3",
      title: "Filter Scholars & Export Annex 1",
      subtitle:
        "Filter approved scholars by any criteria and export the official CHED/UniFAST Annex 1 (.xlsm) workbook.",
      icon: ListFilter,
      statusText: isInitialLoading
        ? "Loading..."
        : `${annex1EligibleCount} matched · Annex 1 ready${
            activeCriteriaCount > 0 ? ` · ${activeCriteriaCount} filter${activeCriteriaCount === 1 ? "" : "s"}` : ""
          }`,
      statusTone: matchingCount > 0 ? "secondary" : "outline",
      completed: false,
    },
  ]

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault()
      const next = (index + 1) % stages.length
      onStageChange(stages[next].id)
      tabRefs.current[next]?.focus()
    } else if (e.key === "Home") {
      e.preventDefault()
      onStageChange(stages[0].id)
      tabRefs.current[0]?.focus()
    } else if (e.key === "End") {
      e.preventDefault()
      const last = stages.length - 1
      onStageChange(stages[last].id)
      tabRefs.current[last]?.focus()
    }
  }

  return (
    <section aria-label="Decision Support Workflow Stages" className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-foreground font-sans">
          Scholarship List Workflow
        </span>
        <span className="text-xs text-muted-foreground font-mono hidden sm:inline">
          Screen duplicates → Set up programs → Filter criteria &amp; export Annex 1
        </span>
      </div>

      <div
        role="tablist"
        aria-label="Decision support stages"
        className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-stretch"
      >
        {stages.map((stage, index) => {
          const isActive = activeStage === stage.id
          const Icon = stage.icon

          return (
            <div key={stage.id} className="relative flex items-stretch">
              <button
                ref={(el) => {
                  tabRefs.current[index] = el
                }}
                type="button"
                role="tab"
                id={`ds-tab-${stage.id}`}
                aria-selected={isActive}
                aria-controls={`ds-panel-${stage.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onStageChange(stage.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                className={cn(
                  "group relative w-full text-left rounded-xl border p-4 transition-all duration-150 flex flex-col justify-between gap-3 cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  isActive
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border hover:border-primary/40"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center justify-center rounded-md px-2 py-0.5 text-[11px] font-mono font-semibold transition-colors",
                        isActive
                          ? "bg-primary-foreground/15 text-primary-foreground ring-1 ring-primary-foreground/25"
                          : "bg-muted text-muted-foreground group-hover:text-foreground"
                      )}
                    >
                      {stage.step}
                    </span>
                    {stage.completed && !isActive && (
                      <CheckCircle2 className="size-3.5 text-primary/80" aria-label="Ready" />
                    )}
                    {isActive && (
                      <span className="text-[11px] font-medium text-primary-foreground/90">
                        Active view
                      </span>
                    )}
                  </div>

                  <div
                    className={cn(
                      "size-8 rounded-md flex items-center justify-center shrink-0 transition-colors",
                      isActive
                        ? "bg-primary-foreground/15 text-primary-foreground"
                        : stage.statusTone === "destructive"
                          ? "bg-destructive/10 text-destructive"
                          : "bg-muted text-primary group-hover:bg-primary/10"
                    )}
                  >
                    <Icon className="size-4" />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <h2
                    className={cn(
                      "text-base font-sans font-semibold tracking-tight leading-snug",
                      isActive ? "text-primary-foreground" : "text-foreground"
                    )}
                  >
                    {stage.title}
                  </h2>
                  <p
                    className={cn(
                      "text-xs leading-relaxed",
                      isActive ? "text-primary-foreground/85" : "text-muted-foreground"
                    )}
                  >
                    {stage.subtitle}
                  </p>
                </div>

                <div
                  className={cn(
                    "flex items-center justify-between gap-2 pt-2 border-t",
                    isActive ? "border-primary-foreground/20" : "border-border/60"
                  )}
                >
                  <Badge
                    variant={isActive ? "outline" : stage.statusTone}
                    className={cn(
                      "font-mono text-[11px] font-medium",
                      isActive
                        ? "bg-primary-foreground/15 text-primary-foreground border-primary-foreground/25"
                        : stage.statusTone === "destructive"
                          ? "bg-destructive/10 text-destructive border-destructive/20"
                          : stage.statusTone === "outline"
                            ? "text-muted-foreground"
                            : undefined
                    )}
                  >
                    {stage.statusText}
                  </Badge>

                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 text-xs font-medium transition-colors",
                      isActive
                        ? "text-primary-foreground"
                        : "text-muted-foreground group-hover:text-primary"
                    )}
                  >
                    {isActive ? "Viewing" : "Open"}
                    <ChevronRight className="size-3.5" />
                  </span>
                </div>
              </button>

              {index < stages.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden md:flex items-center justify-center absolute -right-3 top-1/2 -translate-y-1/2 z-10 size-5 rounded-full bg-background border border-border text-muted-foreground pointer-events-none"
                >
                  <ChevronRight className="size-3" />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
