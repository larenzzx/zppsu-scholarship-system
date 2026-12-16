import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { academicStructure } from "@/features/application/data/academicStructure"
import {
  ACADEMIC_HONORS_OPTIONS,
  CIVIL_STATUS_OPTIONS,
  GOV_ASSISTANCE_OPTIONS,
  INCOME_SOURCE_OPTIONS,
  RELIGION_OPTIONS,
  STUDENT_CLASSIFICATION_OPTIONS,
} from "../constants/criteriaCatalog"
import type { CriteriaBlockId, CriteriaFilterPayload } from "../types/criteriaList"
import CriteriaLocationFilter from "./CriteriaLocationFilter"

interface CriteriaDeepBlocksProps {
  filters: CriteriaFilterPayload
  visibleBlocks: ReadonlySet<CriteriaBlockId>
  onUpdate: (patch: Partial<CriteriaFilterPayload>) => void
  onToggleValue: (
    field:
      | "majors"
      | "studentClassifications"
      | "academicHonors"
      | "govAssistances"
      | "mainIncomeSources"
      | "civilStatuses"
      | "religions",
    value: string
  ) => void
}

export default function CriteriaDeepBlocks({
  filters,
  visibleBlocks,
  onUpdate,
  onToggleValue,
}: CriteriaDeepBlocksProps) {
  const showAcademicDeep = visibleBlocks.has("academic_deep")
  const showHouseholdDeep = visibleBlocks.has("household_deep")
  const showPersonalLocation = visibleBlocks.has("personal_location")
  const showDateRange = visibleBlocks.has("date_range")

  if (!showAcademicDeep && !showHouseholdDeep && !showPersonalLocation && !showDateRange) {
    return null
  }

  const relevantMajors =
    filters.colleges.length > 0 && filters.courses.length > 0
      ? Array.from(
          new Set(
            academicStructure
              .filter((c) => filters.colleges.includes(c.abbr))
              .flatMap((c) => c.programs)
              .filter((p) => filters.courses.includes(p.name))
              .flatMap((p) => p.majors)
          )
        )
      : []

  return (
    <div className="flex flex-col gap-4">
      <Separator />

      {showAcademicDeep && (
        <Card size="sm" className="bg-muted/15">
          <CardHeader>
            <CardTitle className="font-sans text-sm font-semibold">
              GWA, Honors, Classification &amp; Major
            </CardTitle>
            <CardAction>
              <Badge variant="outline" className="font-mono text-xs">
                Academic
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4 flex flex-col gap-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  Previous GWA Range (1.00 best – 5.00)
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step="0.05"
                    min="1"
                    max="5"
                    placeholder="Min (1.00)"
                    value={filters.gwaMin ?? ""}
                    onChange={(e) =>
                      onUpdate({ gwaMin: e.target.value ? Number(e.target.value) : null })
                    }
                    className="h-9 font-mono text-sm"
                  />
                  <span className="text-xs text-muted-foreground">to</span>
                  <Input
                    type="number"
                    step="0.05"
                    min="1"
                    max="5"
                    placeholder="Max (2.00)"
                    value={filters.gwaMax ?? ""}
                    onChange={(e) =>
                      onUpdate({ gwaMax: e.target.value ? Number(e.target.value) : null })
                    }
                    className="h-9 font-mono text-sm"
                  />
                </div>
              </div>

              <div className="md:col-span-4 flex flex-col gap-2">
                <Label className="text-xs font-medium text-muted-foreground">Academic Honors</Label>
                <div className="flex flex-wrap gap-2">
                  {ACADEMIC_HONORS_OPTIONS.map((honor) => (
                    <Button
                      key={honor}
                      type="button"
                      variant={filters.academicHonors.includes(honor) ? "default" : "outline"}
                      size="default"
                      onClick={() => onToggleValue("academicHonors", honor)}
                      className="h-9 px-3 text-xs"
                    >
                      {honor}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-4 flex flex-col gap-2">
                <Label className="text-xs font-medium text-muted-foreground">
                  Student Classification
                </Label>
                <div className="flex flex-wrap gap-2">
                  {STUDENT_CLASSIFICATION_OPTIONS.map((cls) => (
                    <Button
                      key={cls}
                      type="button"
                      variant={filters.studentClassifications.includes(cls) ? "default" : "outline"}
                      size="default"
                      onClick={() => onToggleValue("studentClassifications", cls)}
                      className="h-9 px-3 text-xs"
                    >
                      {cls}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            {relevantMajors.length > 0 && (
              <>
                <Separator />
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 min-h-5">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Program Major ({relevantMajors.length} available)
                    </Label>
                    {filters.majors.length > 0 && (
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        onClick={() => onUpdate({ majors: [] })}
                        className="h-auto p-0 text-xs"
                      >
                        Clear Majors
                      </Button>
                    )}
                  </div>
                  {relevantMajors.length > 6 ? (
                    <ScrollArea className="h-28 w-full overflow-hidden rounded-lg border border-border/70 bg-background">
                      <div className="flex flex-wrap gap-2 p-2 pr-4">
                        {relevantMajors.map((major) => (
                          <Button
                            key={major}
                            type="button"
                            variant={filters.majors.includes(major) ? "default" : "outline"}
                            size="default"
                            onClick={() => onToggleValue("majors", major)}
                            className="h-8 px-3 text-xs"
                          >
                            {major.replace(/^Major in\s+/i, "")}
                          </Button>
                        ))}
                      </div>
                    </ScrollArea>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {relevantMajors.map((major) => (
                        <Button
                          key={major}
                          type="button"
                          variant={filters.majors.includes(major) ? "default" : "outline"}
                          size="default"
                          onClick={() => onToggleValue("majors", major)}
                          className="h-8 px-3 text-xs"
                        >
                          {major.replace(/^Major in\s+/i, "")}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {showHouseholdDeep && (
        <Card size="sm" className="bg-muted/15">
          <CardHeader>
            <CardTitle className="font-sans text-sm font-semibold">
              Government Assistance, Income Source &amp; Household Size
            </CardTitle>
            <CardAction>
              <Badge variant="outline" className="font-mono text-xs">
                Household
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4 flex flex-col gap-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Government Assistance
              </Label>
              <div className="flex flex-wrap gap-2">
                {GOV_ASSISTANCE_OPTIONS.map((gov) => (
                  <Button
                    key={gov}
                    type="button"
                    variant={filters.govAssistances.includes(gov) ? "default" : "outline"}
                    size="default"
                    onClick={() => onToggleValue("govAssistances", gov)}
                    className="h-9 px-3 text-xs"
                  >
                    {gov}
                  </Button>
                ))}
              </div>
              {filters.govAssistances.includes("Others") && (
                <Input
                  id="criteria-gov-assistance-other"
                  aria-label="Specify other government assistance"
                  placeholder="Specify government assistance (optional)..."
                  value={filters.govAssistanceOther}
                  onChange={(e) => onUpdate({ govAssistanceOther: e.target.value })}
                  className="h-8 text-xs mt-1 bg-background"
                />
              )}
            </div>

            <div className="md:col-span-5 flex flex-col gap-2">
              <Label className="text-xs font-medium text-muted-foreground">
                Main Source of Income
              </Label>
              <div className="flex flex-wrap gap-2">
                {INCOME_SOURCE_OPTIONS.map((src) => (
                  <Button
                    key={src}
                    type="button"
                    variant={filters.mainIncomeSources.includes(src) ? "default" : "outline"}
                    size="default"
                    onClick={() => onToggleValue("mainIncomeSources", src)}
                    className="h-9 px-3 text-xs"
                  >
                    {src}
                  </Button>
                ))}
              </div>
              {filters.mainIncomeSources.includes("Others") && (
                <Input
                  id="criteria-income-source-other"
                  aria-label="Specify other main source of income"
                  placeholder="Specify income source (optional)..."
                  value={filters.mainIncomeSourceOther}
                  onChange={(e) => onUpdate({ mainIncomeSourceOther: e.target.value })}
                  className="h-8 text-xs mt-1 bg-background"
                />
              )}
            </div>

            <div className="md:col-span-3 flex flex-col gap-2">
              <Label className="text-xs font-medium text-muted-foreground">Household Members</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="1"
                  max="99"
                  placeholder="Min"
                  value={filters.householdSizeMin ?? ""}
                  onChange={(e) =>
                    onUpdate({
                      householdSizeMin: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="h-9 font-mono text-sm"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="number"
                  min="1"
                  max="99"
                  placeholder="Max"
                  value={filters.householdSizeMax ?? ""}
                  onChange={(e) =>
                    onUpdate({
                      householdSizeMax: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="h-9 font-mono text-sm"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {showPersonalLocation && (
        <Card size="sm" className="bg-muted/15">
          <CardHeader>
            <CardTitle className="font-sans text-sm font-semibold">
              Civil Status, Religion &amp; Address Location
            </CardTitle>
            <CardAction>
              <Badge variant="outline" className="font-mono text-xs">
                Personal
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-4 flex flex-col gap-2">
                <Label className="text-xs font-medium text-muted-foreground">Civil Status</Label>
                <div className="flex flex-wrap gap-2">
                  {CIVIL_STATUS_OPTIONS.map((cs) => (
                    <Button
                      key={cs}
                      type="button"
                      variant={filters.civilStatuses.includes(cs) ? "default" : "outline"}
                      size="default"
                      onClick={() => onToggleValue("civilStatuses", cs)}
                      className="h-9 px-3 text-xs"
                    >
                      {cs}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-8 flex flex-col gap-2">
                <Label className="text-xs font-medium text-muted-foreground">Religion</Label>
                <div className="flex flex-wrap gap-2">
                  {RELIGION_OPTIONS.map((rel) => (
                    <Button
                      key={rel}
                      type="button"
                      variant={filters.religions.includes(rel) ? "default" : "outline"}
                      size="default"
                      onClick={() => onToggleValue("religions", rel)}
                      className="h-9 px-3 text-xs"
                    >
                      {rel}
                    </Button>
                  ))}
                </div>
                {filters.religions.includes("Others") && (
                  <Input
                    id="criteria-religion-other"
                    aria-label="Specify other religion"
                    placeholder="Specify religion (optional, e.g. Baptist)..."
                    value={filters.religionOther}
                    onChange={(e) => onUpdate({ religionOther: e.target.value })}
                    className="h-8 text-xs mt-1 max-w-sm bg-background"
                  />
                )}
              </div>
            </div>

            <Separator />

            <CriteriaLocationFilter filters={filters} onUpdate={onUpdate} />
          </CardContent>
        </Card>
      )}

      {showDateRange && (
        <Card size="sm" className="bg-muted/15">
          <CardHeader>
            <CardTitle className="font-sans text-sm font-semibold">
              Application Submission Date Range
            </CardTitle>
            <CardAction>
              <Badge variant="outline" className="font-mono text-xs">
                Custom &amp; Annex 1
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Tabs
              value={filters.dateRange}
              onValueChange={(val) => {
                if (
                  val === "all" ||
                  val === "today" ||
                  val === "7days" ||
                  val === "30days" ||
                  val === "custom"
                ) {
                  onUpdate({ dateRange: val })
                }
              }}
            >
              <TabsList className="h-9">
                <TabsTrigger value="all" className="px-3 text-xs">All Time</TabsTrigger>
                <TabsTrigger value="today" className="px-3 text-xs">Today</TabsTrigger>
                <TabsTrigger value="7days" className="px-3 text-xs">7 Days</TabsTrigger>
                <TabsTrigger value="30days" className="px-3 text-xs">30 Days</TabsTrigger>
                <TabsTrigger value="custom" className="px-3 text-xs">Custom</TabsTrigger>
              </TabsList>
            </Tabs>

            {filters.dateRange === "custom" && (
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  aria-label="From date"
                  value={filters.fromDate}
                  onChange={(e) => onUpdate({ fromDate: e.target.value })}
                  className="h-9 w-40 font-mono text-sm"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <Input
                  type="date"
                  aria-label="To date"
                  value={filters.toDate}
                  onChange={(e) => onUpdate({ toDate: e.target.value })}
                  className="h-9 w-40 font-mono text-sm"
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
