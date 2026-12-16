import { useMemo, useState } from "react"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { SlidersHorizontal, RotateCcw, ChevronUp } from "lucide-react"
import { academicStructure } from "@/features/application/data/academicStructure"
import { cn } from "@/lib/utils"
import {
  CRITERIA_BLOCK_OPTIONS,
  DEFAULT_VISIBLE_BLOCKS,
  INCOME_BRACKET_OPTIONS,
  SEX_OPTIONS,
} from "../constants/criteriaCatalog"
import type {
  CriteriaBlockId,
  CriteriaFacets,
  CriteriaFilterPayload,
  PrioritySectorKey,
  SavedCriteriaView,
} from "../types/criteriaList"
import CriteriaAcademicBlock from "./CriteriaAcademicBlock"
import CriteriaDeepBlocks from "./CriteriaDeepBlocks"
import CriteriaQuickViewsBar from "./CriteriaQuickViewsBar"
import CriteriaPriorityBlock from "./CriteriaPriorityBlock"
import CriteriaActiveChipsBar from "./CriteriaActiveChipsBar"

interface CriteriaFilterBuilderProps {
  filters: CriteriaFilterPayload
  facets: CriteriaFacets | null
  matchingCount: number
  totalPool: number
  isLoading?: boolean
  visibleBlocks: ReadonlyArray<CriteriaBlockId>
  savedViews: ReadonlyArray<SavedCriteriaView>
  activeViewId: string | null
  onChangeFilters: (next: CriteriaFilterPayload) => void
  onResetFilters: () => void
  onToggleBlock: (blockId: CriteriaBlockId) => void
  onSetVisibleBlocks: (blocks: CriteriaBlockId[]) => void
  onApplyView: (view: SavedCriteriaView) => void
  onSaveCurrentView: (name: string) => void
  onDeleteSavedView: (id: string) => void
}

export default function CriteriaFilterBuilder({
  filters,
  facets,
  matchingCount,
  totalPool,
  isLoading = false,
  visibleBlocks,
  savedViews,
  activeViewId,
  onChangeFilters,
  onResetFilters,
  onToggleBlock,
  onSetVisibleBlocks,
  onApplyView,
  onSaveCurrentView,
  onDeleteSavedView,
}: CriteriaFilterBuilderProps) {
  const [showBlockPicker, setShowBlockPicker] = useState(false)
  const visibleSet = useMemo(() => new Set<CriteriaBlockId>(visibleBlocks), [visibleBlocks])

  const updateFilters = (patch: Partial<CriteriaFilterPayload>) => {
    onChangeFilters({ ...filters, ...patch })
  }

  const toggleStringField = (
    field:
      | "colleges"
      | "courses"
      | "majors"
      | "yearLevels"
      | "studentClassifications"
      | "academicHonors"
      | "sexes"
      | "civilStatuses"
      | "religions"
      | "monthlyIncomeBrackets"
      | "govAssistances"
      | "mainIncomeSources"
      | "pwdTypes"
      | "ipTribes"
      | "athleteLevels"
      | "indigentTypes",
    value: string
  ) => {
    const current = filters[field]
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value]

    if (field === "colleges") {
      if (next.length === 0) {
        onChangeFilters({
          ...filters,
          colleges: [],
          courses: [],
          majors: [],
        })
        return
      }
      const allowedPrograms = academicStructure
        .filter((c) => next.includes(c.abbr))
        .flatMap((c) => c.programs)
      const allowedCourseNames = new Set(allowedPrograms.map((p) => p.name))
      const nextCourses = filters.courses.filter((c) => allowedCourseNames.has(c))
      const allowedMajors = new Set(
        nextCourses.length === 0
          ? []
          : allowedPrograms
              .filter((p) => nextCourses.includes(p.name))
              .flatMap((p) => p.majors)
      )
      onChangeFilters({
        ...filters,
        colleges: next,
        courses: nextCourses,
        majors: filters.majors.filter((m) => allowedMajors.has(m)),
      })
      return
    }

    if (field === "courses") {
      if (next.length === 0) {
        onChangeFilters({
          ...filters,
          courses: [],
          majors: [],
        })
        return
      }
      const allowedMajors = new Set(
        academicStructure
          .filter((c) => filters.colleges.length === 0 || filters.colleges.includes(c.abbr))
          .flatMap((c) => c.programs)
          .filter((p) => next.includes(p.name))
          .flatMap((p) => p.majors)
      )
      onChangeFilters({
        ...filters,
        courses: next,
        majors: filters.majors.filter((m) => allowedMajors.has(m)),
      })
      return
    }

    const otherPatch: Partial<CriteriaFilterPayload> = {}
    if (value === "Others" && current.includes("Others")) {
      if (field === "govAssistances") otherPatch.govAssistanceOther = ""
      if (field === "mainIncomeSources") otherPatch.mainIncomeSourceOther = ""
      if (field === "religions") otherPatch.religionOther = ""
      if (field === "pwdTypes") otherPatch.pwdTypeOther = ""
      if (field === "ipTribes") otherPatch.ipTribeOther = ""
    }

    onChangeFilters({ ...filters, ...otherPatch, [field]: next })
  }

  const togglePrioritySector = (sector: PrioritySectorKey) => {
    const exists = filters.prioritySectors.includes(sector)
    const next = exists
      ? filters.prioritySectors.filter((s) => s !== sector)
      : [...filters.prioritySectors, sector]

    const subFilterPatch: Partial<CriteriaFilterPayload> = {}
    if (exists && sector === "pwd") {
      subFilterPatch.pwdTypes = []
      subFilterPatch.pwdTypeOther = ""
    }
    if (exists && sector === "ip") {
      subFilterPatch.ipTribes = []
      subFilterPatch.ipTribeOther = ""
    }
    if (exists && sector === "indigent") subFilterPatch.indigentTypes = []
    if (exists && sector === "athleteArtist") subFilterPatch.athleteLevels = []

    onChangeFilters({ ...filters, ...subFilterPatch, prioritySectors: next })
  }

  const availablePrograms = useMemo(() => {
    if (filters.colleges.length === 0) return []
    const selectedColleges = academicStructure.filter((c) =>
      filters.colleges.includes(c.abbr)
    )
    return selectedColleges.flatMap((c) =>
      c.programs.map((p) => ({
        collegeAbbr: c.abbr,
        name: p.name,
        abbr: p.abbr,
      }))
    )
  }, [filters.colleges])

  const programAbbrByName = useMemo(
    () =>
      new Map(
        academicStructure.flatMap((c) =>
          c.programs.map((p) => [p.name, p.abbr] as const)
        )
      ),
    []
  )

  const showAcademicCore = visibleSet.has("academic_core")
  const showSex = visibleSet.has("sex")
  const showIncome = visibleSet.has("monthly_income")
  const showPriority = visibleSet.has("priority_sectors")

  return (
    <Card>
      <CardHeader className="border-b gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle className="font-sans text-lg font-semibold">
              Criteria Selection
            </CardTitle>
            <Badge
              variant={!isLoading && matchingCount === 0 ? "destructive" : "secondary"}
              className="font-mono text-xs tabular-nums"
            >
              {isLoading ? "Loading…" : `${matchingCount} of ${totalPool} approved`}
            </Badge>
          </div>
          <CardDescription>
            Scholars must match every category you select. Picking multiple options inside the same category matches any of them.
          </CardDescription>
        </div>

        <CardAction className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={showBlockPicker ? "secondary" : "outline"}
            size="lg"
            onClick={() => setShowBlockPicker((prev) => !prev)}
            className="h-9 px-3.5 text-sm"
          >
            {showBlockPicker ? (
              <ChevronUp data-icon="inline-start" />
            ) : (
              <SlidersHorizontal data-icon="inline-start" />
            )}
            Choose Criteria
            <Badge variant={showBlockPicker ? "default" : "secondary"} className="font-mono text-xs ml-1">
              {visibleBlocks.length}/{CRITERIA_BLOCK_OPTIONS.length}
            </Badge>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={onResetFilters}
            className="h-9 px-3 text-sm text-muted-foreground hover:text-foreground"
          >
            <RotateCcw data-icon="inline-start" />
            Reset
          </Button>
        </CardAction>

        <div className="col-span-full flex flex-col gap-3">
          <CriteriaQuickViewsBar
            savedViews={savedViews}
            activeViewId={activeViewId}
            onApplyView={onApplyView}
            onSaveCurrentView={onSaveCurrentView}
            onDeleteSavedView={onDeleteSavedView}
          />

          {showBlockPicker && (
            <Card size="sm" className="bg-muted/25">
              <CardHeader className="pb-2">
                <div className="flex flex-col gap-0.5">
                  <CardTitle className="font-sans text-sm font-semibold">
                    Choose Visible Criteria Blocks
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Check the application criteria you want available on your workspace. Changes save automatically.
                  </CardDescription>
                </div>
                <CardAction className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      onSetVisibleBlocks(CRITERIA_BLOCK_OPTIONS.map((b) => b.id))
                    }
                    className="h-8 px-2.5 text-xs"
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onSetVisibleBlocks([...DEFAULT_VISIBLE_BLOCKS])}
                    className="h-8 px-2.5 text-xs"
                  >
                    Default ({DEFAULT_VISIBLE_BLOCKS.length})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setShowBlockPicker(false)}
                    className="h-8 px-3 text-xs"
                  >
                    Done
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {CRITERIA_BLOCK_OPTIONS.map((block) => {
                  const enabled = visibleSet.has(block.id)
                  const checkboxId = `criteria-block-${block.id}`
                  return (
                    <Label
                      key={block.id}
                      htmlFor={checkboxId}
                      className={cn(
                        "flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer transition-colors",
                        enabled
                          ? "border-primary/50 bg-card text-foreground"
                          : "border-border bg-background/70 text-muted-foreground hover:bg-card hover:text-foreground"
                      )}
                    >
                      <Checkbox
                        id={checkboxId}
                        checked={enabled}
                        onCheckedChange={() => onToggleBlock(block.id)}
                        className="mt-0.5 shrink-0"
                      />
                      <span className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-sm font-medium leading-snug text-foreground">
                          {block.label}
                        </span>
                        <span className="text-xs font-normal leading-snug text-muted-foreground">
                          {block.hint}
                        </span>
                      </span>
                    </Label>
                  )
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-5 pt-1">
        {showAcademicCore && (
          <CriteriaAcademicBlock
            filters={filters}
            facets={facets}
            availablePrograms={availablePrograms}
            onToggleField={toggleStringField}
            onUpdate={updateFilters}
          />
        )}

        {(showSex || showIncome) && (
          <>
            {showAcademicCore && <Separator />}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {showSex && (
                <div
                  className={cn(
                    "flex flex-col gap-2.5",
                    showIncome ? "lg:col-span-3" : "lg:col-span-12"
                  )}
                >
                  <Label className="text-sm font-semibold text-foreground">Sex</Label>
                  <div className="flex flex-wrap gap-2">
                    {SEX_OPTIONS.map((sex) => {
                      const active = filters.sexes.includes(sex)
                      const count = facets?.sexes[sex] ?? 0
                      return (
                        <Button
                          key={sex}
                          type="button"
                          variant={active ? "default" : "outline"}
                          size="lg"
                          onClick={() => toggleStringField("sexes", sex)}
                          className={cn(
                            "h-9 px-3.5 gap-2 text-sm transition-opacity",
                            !active && count === 0 && "opacity-50 hover:opacity-100"
                          )}
                        >
                          <span>{sex}</span>
                          <Badge
                            variant={active ? "secondary" : "outline"}
                            className="font-mono text-xs tabular-nums px-1.5"
                          >
                            {count}
                          </Badge>
                        </Button>
                      )
                    })}
                  </div>
                </div>
              )}

              {showIncome && (
                <div
                  className={cn(
                    "flex flex-col gap-2.5",
                    showSex ? "lg:col-span-9" : "lg:col-span-12"
                  )}
                >
                  <Label className="text-sm font-semibold text-foreground">
                    Monthly Household Income
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {INCOME_BRACKET_OPTIONS.map((bracket) => {
                      const active = filters.monthlyIncomeBrackets.includes(bracket.value)
                      const count = facets?.incomeBrackets[bracket.value] ?? 0
                      return (
                        <Button
                          key={bracket.value}
                          type="button"
                          variant={active ? "default" : "outline"}
                          size="lg"
                          title={bracket.value}
                          onClick={() =>
                            toggleStringField("monthlyIncomeBrackets", bracket.value)
                          }
                          className={cn(
                            "h-9 px-3.5 gap-2 text-sm transition-opacity",
                            !active && count === 0 && "opacity-50 hover:opacity-100"
                          )}
                        >
                          <span>{bracket.short}</span>
                          <Badge
                            variant={active ? "secondary" : "outline"}
                            className="font-mono text-xs tabular-nums px-1.5"
                          >
                            {count}
                          </Badge>
                        </Button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {showPriority && (
          <>
            {(showAcademicCore || showSex || showIncome) && <Separator />}
            <CriteriaPriorityBlock
              filters={filters}
              facets={facets}
              onToggleSector={togglePrioritySector}
              onChangeMatchMode={(mode) => updateFilters({ priorityMatchMode: mode })}
              onToggleSubFilter={toggleStringField}
              onUpdate={updateFilters}
            />
          </>
        )}

        <CriteriaDeepBlocks
          filters={filters}
          visibleBlocks={visibleSet}
          onUpdate={updateFilters}
          onToggleValue={toggleStringField}
        />

        <CriteriaActiveChipsBar
          filters={filters}
          programAbbrByName={programAbbrByName}
          onRemoveStringValue={toggleStringField}
          onRemovePriority={togglePrioritySector}
          onUpdate={updateFilters}
          onResetAll={onResetFilters}
        />
      </CardContent>
    </Card>
  )
}
