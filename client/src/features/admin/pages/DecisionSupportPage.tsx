import { useState, useEffect, useCallback } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { HelpCircle, X } from "lucide-react"
import { apiClient as api } from "@/lib/axios"
import DecisionWorkflowStepper, {
  type DecisionStageId,
} from "../components/DecisionWorkflowStepper"
import MasterlistCrossRefTab from "../components/MasterlistCrossRefTab"
import CriteriaListBuilderTab from "../components/CriteriaListBuilderTab"
import ScholarshipProgramsTab from "../components/ScholarshipProgramsTab"
import type {
  FlaggedApplicationRecord,
  OfficialUploadRecord,
  ScholarshipProgram,
} from "../types/decisionSupport"

const GUIDE_STORAGE_KEY = "zppsu-ds-guide-dismissed:v2"
const ACTIVE_STAGE_STORAGE_KEY = "zppsu-ds-active-stage:v2"
const VALID_STAGES: ReadonlyArray<DecisionStageId> = [
  "cross-reference",
  "scholarship-programs",
  "criteria-builder",
]

export default function DecisionSupportPage() {
  const [activeStage, setActiveStageState] = useState<DecisionStageId>(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_STAGE_STORAGE_KEY)
      if (saved && VALID_STAGES.includes(saved as DecisionStageId)) {
        return saved as DecisionStageId
      }
    } catch {
      // Ignore storage access errors
    }
    return "criteria-builder"
  })

  const setActiveStage = useCallback((stage: DecisionStageId) => {
    setActiveStageState(stage)
    try {
      localStorage.setItem(ACTIVE_STAGE_STORAGE_KEY, stage)
    } catch {
      // Ignore storage quota errors
    }
  }, [])

  const [uploads, setUploads] = useState<OfficialUploadRecord[]>([])
  const [flags, setFlags] = useState<FlaggedApplicationRecord[]>([])
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [refreshSignal, setRefreshSignal] = useState(0)
  const [programsCount, setProgramsCount] = useState<number | null>(null)

  const handleProgramsLoaded = useCallback((programs: ScholarshipProgram[]) => {
    setProgramsCount(programs.filter((p) => p.isActive).length)
  }, [])

  useEffect(() => {
    api
      .get("/scholarship-programs")
      .then((res) => handleProgramsLoaded((res as unknown as { programs: ScholarshipProgram[] }).programs))
      .catch((error) => console.error("Failed to load scholarship programs", error))
  }, [handleProgramsLoaded])

  const [builderMetrics, setBuilderMetrics] = useState({
    matchingCount: 0,
    annex1EligibleCount: 0,
    activeCriteriaCount: 0,
  })

  const [showGuide, setShowGuide] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GUIDE_STORAGE_KEY) !== "true"
    } catch {
      return true
    }
  })

  const dismissGuide = () => {
    setShowGuide(false)
    try {
      localStorage.setItem(GUIDE_STORAGE_KEY, "true")
    } catch {
      // Ignore storage quota errors
    }
  }

  const fetchCrossRefData = useCallback(async () => {
    try {
      const [uploadsRes, flagsRes] = await Promise.all([
        api.get("/decision-support/history"),
        api.get("/decision-support/flags"),
      ])
      setUploads(Array.isArray(uploadsRes) ? (uploadsRes as OfficialUploadRecord[]) : [])
      setFlags(Array.isArray(flagsRes) ? (flagsRes as FlaggedApplicationRecord[]) : [])
    } catch (error) {
      console.error("Failed to fetch decision support cross-reference data", error)
    }
  }, [])

  useEffect(() => {
    let active = true
    const loadInitial = async () => {
      setIsInitialLoading(true)
      await fetchCrossRefData()
      if (active) setIsInitialLoading(false)
    }
    loadInitial()
    return () => {
      active = false
    }
  }, [fetchCrossRefData])

  const handleMetricsUpdate = useCallback(
    (metrics: {
      matchingCount: number
      annex1EligibleCount: number
      activeCriteriaCount: number
    }) => {
      setBuilderMetrics(metrics)
    },
    []
  )

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-serif font-bold tracking-tight text-foreground">
            Decision Support
          </h1>
          <p className="text-sm text-muted-foreground">
            Screen duplicate beneficiaries, set up scholarship programs, filter eligible applicants by criteria, and export the official CHED/UniFAST Annex 1 Excel workbook.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => setShowGuide((prev) => !prev)}
          className="h-9 px-3.5 w-fit shrink-0 text-sm"
        >
          <HelpCircle data-icon="inline-start" />
          {showGuide ? "Hide Quick Guide" : "How It Works"}
        </Button>
      </div>

      {/* Dismissible 2-Step Orientation Card */}
      {showGuide && (
        <Card size="sm">
          <CardHeader>
            <CardTitle className="font-sans text-xs font-semibold uppercase tracking-wider text-primary">
              Quick Guide — How Scholarship List Generation Works
            </CardTitle>
            <CardAction>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={dismissGuide}
                aria-label="Dismiss quick guide"
              >
                <X />
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm text-muted-foreground leading-relaxed">
            <Card size="sm" className="bg-muted/35 ring-0">
              <CardContent className="flex flex-col gap-1">
                <p className="font-semibold text-foreground">1. Screen Duplicates First</p>
                <p className="text-xs leading-relaxed">
                  Upload official TES, CHED, or UniFAST lists to flag existing grantees so they are automatically held out of exported lists.
                </p>
              </CardContent>
            </Card>
            <Card size="sm" className="bg-muted/35 ring-0">
              <CardContent className="flex flex-col gap-1">
                <p className="font-semibold text-foreground">2. Set Up Scholarship Programs</p>
                <p className="text-xs leading-relaxed">
                  Record each sponsor&apos;s grant once: name, slots, target sectors, default filters and ranking weights. Next school year starts from these saved settings.
                </p>
              </CardContent>
            </Card>
            <Card size="sm" className="bg-muted/35 ring-0">
              <CardContent className="flex flex-col gap-1">
                <p className="font-semibold text-foreground">
                  3. Filter Eligible Applicants &amp; Export Annex 1
                </p>
                <p className="text-xs leading-relaxed">
                  Only Approved scholars appear here automatically. Pick any criteria (College, Program, Year Level, Sex, Household Income, Priority Sectors, etc.) — the table adapts to your selections — then export the official CHED/UniFAST Annex 1 (.xlsm) workbook.
                </p>
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      )}

      {/* 2-Step Workflow Stepper */}
      <DecisionWorkflowStepper
        activeStage={activeStage}
        onStageChange={setActiveStage}
        uploadsCount={uploads.length}
        flagsCount={flags.length}
        programsCount={programsCount}
        matchingCount={builderMetrics.matchingCount}
        annex1EligibleCount={builderMetrics.annex1EligibleCount}
        activeCriteriaCount={builderMetrics.activeCriteriaCount}
        isInitialLoading={isInitialLoading}
      />

      {/* Active Stage Panel */}
      <div
        role="tabpanel"
        id={`ds-panel-${activeStage}`}
        aria-labelledby={`ds-tab-${activeStage}`}
      >
        {activeStage === "cross-reference" && (
          <MasterlistCrossRefTab
            uploads={uploads}
            flags={flags}
            onRefresh={() => {
              fetchCrossRefData()
              setRefreshSignal((s) => s + 1)
            }}
            onGoToCriteriaBuilder={() => setActiveStage("criteria-builder")}
          />
        )}

        {activeStage === "scholarship-programs" && (
          <ScholarshipProgramsTab onProgramsLoaded={handleProgramsLoaded} />
        )}

        {activeStage === "criteria-builder" && (
          <CriteriaListBuilderTab
            refreshSignal={refreshSignal}
            onInspectFlags={() => setActiveStage("cross-reference")}
            onManagePrograms={() => setActiveStage("scholarship-programs")}
            onMetricsUpdate={handleMetricsUpdate}
          />
        )}
      </div>
    </div>
  )
}
