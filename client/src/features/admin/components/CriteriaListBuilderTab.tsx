import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ShieldAlert } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { apiClient } from "@/lib/axios"
import {
  DEFAULT_CRITERIA_FILTERS,
  DEFAULT_VISIBLE_BLOCKS,
} from "../constants/criteriaCatalog"
import { deriveDynamicColumns } from "../constants/criteriaDynamicColumns"
import { countActiveCriteria, withDefaultCriteria } from "../utils/criteriaCount"
import { triggerBlobDownload } from "../utils/download"
import { useCurrentCycle } from "../hooks/useCurrentCycle"
import type { CycleValue } from "./CycleSelect"
import type {
  CriteriaApplicantRow,
  CriteriaBlockId,
  CriteriaFacets,
  CriteriaFilterPayload,
  CriteriaListResponse,
  CriteriaListSummary,
  SavedCriteriaView,
} from "../types/criteriaList"
import type { ScholarshipProgram } from "../types/decisionSupport"
import CriteriaFilterBuilder from "./CriteriaFilterBuilder"
import ProgramSelectorBar from "./ProgramSelectorBar"
import CriteriaExportBar from "./CriteriaExportBar"
import CriteriaListTable from "./CriteriaListTable"

const VISIBLE_BLOCKS_KEY = "zppsu-ds-visible-blocks:v2"
const SAVED_VIEWS_KEY = "zppsu-ds-saved-views:v2"

interface CriteriaListBuilderTabProps {
  refreshSignal: number
  onInspectFlags: () => void
  onManagePrograms: () => void
  onMetricsUpdate: (metrics: {
    matchingCount: number
    annex1EligibleCount: number
    activeCriteriaCount: number
  }) => void
}

const readStoredArray = <T,>(key: string, fallback: ReadonlyArray<T>): T[] => {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return [...fallback]
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as T[]) : [...fallback]
  } catch {
    return [...fallback]
  }
}

export default function CriteriaListBuilderTab({
  refreshSignal,
  onInspectFlags,
  onManagePrograms,
  onMetricsUpdate,
}: CriteriaListBuilderTabProps) {
  const [program, setProgram] = useState<ScholarshipProgram | null>(null)
  const currentCycle = useCurrentCycle()
  const [chosenCycle, setChosenCycle] = useState<CycleValue | null>(null)
  // The cycle lives outside `filters` so programs, views and Reset never change the term
  const cycle =
    chosenCycle ??
    (currentCycle && { schoolYear: currentCycle.currentSchoolYear, semester: currentCycle.currentSemester })
  const schoolYear = cycle?.schoolYear
  const semester = cycle?.semester
  const [filters, setFilters] = useState<CriteriaFilterPayload>({ ...DEFAULT_CRITERIA_FILTERS })
  const [visibleBlocks, setVisibleBlocks] = useState<CriteriaBlockId[]>(() =>
    readStoredArray<CriteriaBlockId>(VISIBLE_BLOCKS_KEY, DEFAULT_VISIBLE_BLOCKS)
  )
  const [savedViews, setSavedViews] = useState<SavedCriteriaView[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_VIEWS_KEY)
      const parsed: unknown = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? (parsed as SavedCriteriaView[]) : []
    } catch {
      return []
    }
  })

  const [activeViewId, setActiveViewId] = useState<string | null>("all-approved")

  const [rows, setRows] = useState<CriteriaApplicantRow[]>([])
  const [summary, setSummary] = useState<CriteriaListSummary>({
    totalPool: 0,
    matchingCount: 0,
    annex1EligibleCount: 0,
    flaggedInPoolCount: 0,
    flaggedExcludedCount: 0,
  })
  const [facets, setFacets] = useState<CriteriaFacets | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [isFetching, setIsFetching] = useState(false)
  const [isExportingAnnex1, setIsExportingAnnex1] = useState(false)
  const requestSeqRef = useRef(0)

  const { columns: dynamicColumns, criteriaColumns } = useMemo(
    () => deriveDynamicColumns(filters),
    [filters]
  )

  const activeCriteriaCount = useMemo(() => countActiveCriteria(filters), [filters])

  const fetchCriteriaList = useCallback(async () => {
    if (!schoolYear || !semester) return
    const seq = ++requestSeqRef.current
    setIsFetching(true)
    try {
      const res = (await apiClient.post("/decision-support/criteria-list", {
        filters: { ...filters, schoolYear, semester },
      })) as CriteriaListResponse

      if (seq !== requestSeqRef.current) return

      if (res?.success) {
        setRows(res.rows)
        setSummary(res.summary)
        setFacets(res.facets)
        const validIds = new Set(res.rows.map((r) => r.id))
        setSelectedIds((prev) => {
          const next = new Set<number>()
          prev.forEach((id) => {
            if (validIds.has(id)) next.add(id)
          })
          return next
        })
        onMetricsUpdate({
          matchingCount: res.summary.matchingCount,
          annex1EligibleCount: res.summary.annex1EligibleCount,
          activeCriteriaCount,
        })
      }
    } catch (error) {
      if (seq !== requestSeqRef.current) return
      console.error("Failed to fetch filtered scholar list", error)
      toast.error("Unable to load approved scholar list. Please try again.")
    } finally {
      if (seq === requestSeqRef.current) {
        setIsInitialLoading(false)
        setIsFetching(false)
      }
    }
  }, [filters, schoolYear, semester, activeCriteriaCount, onMetricsUpdate])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchCriteriaList()
    }, 150)
    return () => window.clearTimeout(timer)
  }, [fetchCriteriaList, refreshSignal])

  const handleSetVisibleBlocks = (next: CriteriaBlockId[]) => {
    const safeNext = next.length > 0 ? next : [...DEFAULT_VISIBLE_BLOCKS]
    setVisibleBlocks(safeNext)
    try {
      localStorage.setItem(VISIBLE_BLOCKS_KEY, JSON.stringify(safeNext))
    } catch {
      // Ignore storage errors
    }
  }

  const handleToggleBlock = (blockId: CriteriaBlockId) => {
    setVisibleBlocks((prev) => {
      const next = prev.includes(blockId)
        ? prev.filter((id) => id !== blockId)
        : [...prev, blockId]
      const safeNext = next.length > 0 ? next : prev
      try {
        localStorage.setItem(VISIBLE_BLOCKS_KEY, JSON.stringify(safeNext))
      } catch {
        // Ignore storage errors
      }
      return safeNext
    })
  }

  const handleApplyView = (view: SavedCriteriaView) => {
    setFilters({ ...DEFAULT_CRITERIA_FILTERS, ...view.filters })
    setActiveViewId(view.id)
    setSelectedIds(new Set())
  }

  const handleSaveCurrentView = (name: string) => {
    const newView: SavedCriteriaView = {
      id: `custom-${Date.now()}`,
      name,
      filters: { ...filters },
    }
    const next = [...savedViews, newView]
    setSavedViews(next)
    setActiveViewId(newView.id)
    try {
      localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage errors
    }
    toast.success(`Saved quick view "${name}".`)
  }

  const handleDeleteSavedView = (id: string) => {
    const next = savedViews.filter((v) => v.id !== id)
    setSavedViews(next)
    if (activeViewId === id) setActiveViewId(null)
    try {
      localStorage.setItem(SAVED_VIEWS_KEY, JSON.stringify(next))
    } catch {
      // Ignore storage errors
    }
  }

  const handleSelectProgram = (next: ScholarshipProgram | null) => {
    setProgram(next)
    setFilters(next ? withDefaultCriteria(next.criteria) : { ...DEFAULT_CRITERIA_FILTERS })
    setActiveViewId(next ? null : "all-approved")
    setSelectedIds(new Set())
  }

  const handleResetFilters = () => {
    setProgram(null)
    setFilters({ ...DEFAULT_CRITERIA_FILTERS })
    setActiveViewId("all-approved")
    setSelectedIds(new Set())
  }

  const handleToggleRow = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleToggleAllRows = () => {
    const allSelected = rows.length > 0 && rows.every((r) => selectedIds.has(r.id))
    if (allSelected) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(rows.map((r) => r.id)))
    }
  }

  const selectedAnnex1Count = useMemo(
    () => rows.filter((r) => selectedIds.has(r.id) && r.isAnnex1Eligible).length,
    [rows, selectedIds]
  )

  const effectiveAnnex1Count =
    selectedIds.size > 0 ? selectedAnnex1Count : summary.annex1EligibleCount

  const handleExportAnnex1 = async () => {
    if (effectiveAnnex1Count === 0) {
      toast.error("No matching approved scholars available for Annex 1 export.")
      return
    }
    setIsExportingAnnex1(true)
    try {
      const data = (await apiClient.post(
        "/reports/tes-annex1/filtered",
        {
          filters: { ...filters, schoolYear, semester },
          selectedIds: selectedIds.size > 0 ? Array.from(selectedIds) : undefined,
        },
        { responseType: "blob" }
      )) as BlobPart

      const stamp = new Date().toISOString().slice(0, 10)
      triggerBlobDownload(data, `TES_Annex_1_ZPPSU_${stamp}.xlsm`)
      toast.success(
        `Downloaded official CHED/UniFAST Annex 1 (.xlsm) with ${effectiveAnnex1Count} approved scholar${effectiveAnnex1Count === 1 ? "" : "s"}.`
      )
    } catch (error) {
      console.error("Annex 1 export failed", error)
      toast.error("Failed to generate official Annex 1 workbook.")
    } finally {
      setIsExportingAnnex1(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {!isInitialLoading && summary.flaggedInPoolCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2 text-foreground">
            <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong className="font-mono tabular-nums">{summary.flaggedInPoolCount}</strong>{" "}
              applicant{summary.flaggedInPoolCount === 1 ? " is" : "s are"} on duplicate hold and
              automatically excluded from exports.
            </span>
          </div>
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={onInspectFlags}
            className="h-auto p-0 text-xs font-semibold"
          >
            Review in Step 1
          </Button>
        </div>
      )}

      <ProgramSelectorBar
        filters={filters}
        program={program}
        onSelectProgram={handleSelectProgram}
        onManagePrograms={onManagePrograms}
        cycle={cycle}
        currentSchoolYear={currentCycle?.currentSchoolYear ?? null}
        onCycleChange={(next) => {
          setChosenCycle(next)
          setSelectedIds(new Set())
        }}
      />

      <CriteriaFilterBuilder
        filters={filters}
        facets={facets}
        matchingCount={summary.matchingCount}
        totalPool={summary.totalPool}
        isLoading={isInitialLoading}
        visibleBlocks={visibleBlocks}
        savedViews={savedViews}
        activeViewId={activeViewId}
        onChangeFilters={(next) => {
          setFilters(next)
          setActiveViewId(null)
        }}
        onResetFilters={handleResetFilters}
        onToggleBlock={handleToggleBlock}
        onSetVisibleBlocks={handleSetVisibleBlocks}
        onApplyView={handleApplyView}
        onSaveCurrentView={handleSaveCurrentView}
        onDeleteSavedView={handleDeleteSavedView}
      />

      <Card className="gap-0 py-0">
        <CardHeader className="border-b px-4 py-3.5">
          <CriteriaExportBar
            search={filters.search}
            sortBy={filters.sortBy}
            effectiveAnnex1Count={effectiveAnnex1Count}
            isExporting={isExportingAnnex1}
            onSearchChange={(val) => {
              setFilters({ ...filters, search: val })
              setActiveViewId(null)
            }}
            onSortChange={(val) => {
              setFilters({ ...filters, sortBy: val })
              setActiveViewId(null)
            }}
            onExportAnnex1={handleExportAnnex1}
          />
        </CardHeader>

        <CardContent className="p-0">
          <CriteriaListTable
            rows={rows}
            selectedColumns={dynamicColumns}
            highlightedColumns={criteriaColumns}
            selectedIds={selectedIds}
            isLoading={isInitialLoading}
            isRefreshing={isFetching && !isInitialLoading}
            onToggleRow={handleToggleRow}
            onToggleAllRows={handleToggleAllRows}
            onResetFilters={handleResetFilters}
          />
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-muted-foreground bg-background">
          <span className="font-mono tabular-nums">
            Showing {rows.length} approved scholar{rows.length === 1 ? "" : "s"}
            {selectedIds.size > 0 ? ` · ${selectedIds.size} selected for export` : ""}
          </span>
          <span>Exports use the official CHED/UniFAST Annex 1 (.xlsm) template · Recorded in Audit Logs.</span>
        </CardFooter>
      </Card>
    </div>
  )
}
