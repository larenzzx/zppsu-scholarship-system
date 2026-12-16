import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { academicStructure } from "@/features/application/data/academicStructure"
import { cn } from "@/lib/utils"
import { YEAR_LEVEL_OPTIONS } from "../constants/criteriaCatalog"
import type { CriteriaFacets, CriteriaFilterPayload } from "../types/criteriaList"

interface ProgramOption {
  readonly collegeAbbr: string
  readonly name: string
  readonly abbr: string
}

interface CriteriaAcademicBlockProps {
  filters: CriteriaFilterPayload
  facets: CriteriaFacets | null
  availablePrograms: ReadonlyArray<ProgramOption>
  onToggleField: (field: "colleges" | "courses" | "yearLevels", value: string) => void
  onUpdate: (patch: Partial<CriteriaFilterPayload>) => void
}

export default function CriteriaAcademicBlock({
  filters,
  facets,
  availablePrograms,
  onToggleField,
  onUpdate,
}: CriteriaAcademicBlockProps) {
  const needsProgramScroll = availablePrograms.length > 6

  const renderProgramButtons = () =>
    availablePrograms.map((prog) => {
      const active = filters.courses.includes(prog.name)
      const count = facets?.courses[prog.name] ?? 0
      return (
        <Button
          key={`${prog.collegeAbbr}-${prog.name}`}
          type="button"
          variant={active ? "default" : "outline"}
          size="lg"
          title={prog.name}
          onClick={() => onToggleField("courses", prog.name)}
          className={cn(
            "h-9 px-3.5 gap-2 text-sm transition-opacity",
            !active && count === 0 && "opacity-50 hover:opacity-100"
          )}
        >
          <span className="font-mono font-semibold">{prog.abbr}</span>
          <span className="max-w-[210px] truncate hidden sm:inline font-normal opacity-90">
            {prog.name.replace(/^Bachelor of (Science in )?/i, "")}
          </span>
          <Badge
            variant={active ? "secondary" : "outline"}
            className="font-mono text-xs tabular-nums px-1.5"
          >
            {count}
          </Badge>
        </Button>
      )
    })

  return (
    <div className="flex flex-col gap-5">
      {/* Colleges */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2 min-h-6">
          <Label className="text-sm font-semibold text-foreground">College</Label>
          {filters.colleges.length > 0 && (
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={() => onUpdate({ colleges: [], courses: [], majors: [] })}
              className="h-auto p-0 text-xs"
            >
              All Colleges
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {academicStructure.map((college) => {
            const active = filters.colleges.includes(college.abbr)
            const count = facets?.colleges[college.abbr] ?? 0
            return (
              <Button
                key={college.abbr}
                type="button"
                variant={active ? "default" : "outline"}
                size="lg"
                title={college.name}
                onClick={() => onToggleField("colleges", college.abbr)}
                className={cn(
                  "h-9 px-3.5 gap-2 text-sm transition-opacity",
                  !active && count === 0 && "opacity-50 hover:opacity-100"
                )}
              >
                <span className="font-mono font-semibold">{college.abbr}</span>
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

      {/* Cascading Programs / Courses — shown only after selecting at least one College */}
      {filters.colleges.length > 0 && availablePrograms.length > 0 && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 min-h-6">
            <Label className="text-sm font-semibold text-foreground">
              Program / Course
              <span className="font-normal text-muted-foreground text-xs">
                (under {filters.colleges.join(", ")})
              </span>
            </Label>
            {filters.courses.length > 0 && (
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => onUpdate({ courses: [], majors: [] })}
                className="h-auto p-0 text-xs"
              >
                Clear Programs
              </Button>
            )}
          </div>

          {needsProgramScroll ? (
            <ScrollArea className="h-40 w-full overflow-hidden rounded-lg border border-border/70 bg-muted/15">
              <div className="flex flex-wrap gap-2 p-2.5 pr-4">{renderProgramButtons()}</div>
            </ScrollArea>
          ) : (
            <div className="flex flex-wrap gap-2">{renderProgramButtons()}</div>
          )}
        </div>
      )}

      {/* Year Level */}
      <div className="flex flex-col gap-2.5">
        <Label className="text-sm font-semibold text-foreground">Year Level</Label>
        <div className="flex flex-wrap gap-2">
          {YEAR_LEVEL_OPTIONS.map((yr) => {
            const active = filters.yearLevels.includes(yr.value)
            const count = facets?.yearLevels[yr.value] ?? 0
            return (
              <Button
                key={yr.value}
                type="button"
                variant={active ? "default" : "outline"}
                size="lg"
                onClick={() => onToggleField("yearLevels", yr.value)}
                className={cn(
                  "h-9 px-3.5 gap-2 text-sm transition-opacity",
                  !active && count === 0 && "opacity-50 hover:opacity-100"
                )}
              >
                <span>{yr.label}</span>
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
    </div>
  )
}
