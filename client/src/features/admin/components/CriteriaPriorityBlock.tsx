import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import {
  ATHLETE_LEVEL_OPTIONS,
  INDIGENT_TYPE_OPTIONS,
  IP_TRIBE_OPTIONS,
  PRIORITY_SECTOR_OPTIONS,
  PWD_TYPE_OPTIONS,
} from "../constants/criteriaCatalog"
import type {
  CriteriaFacets,
  CriteriaFilterPayload,
  PrioritySectorKey,
} from "../types/criteriaList"

interface CriteriaPriorityBlockProps {
  filters: CriteriaFilterPayload
  facets: CriteriaFacets | null
  onToggleSector: (sector: PrioritySectorKey) => void
  onChangeMatchMode: (mode: "any" | "all") => void
  onToggleSubFilter: (
    field: "pwdTypes" | "ipTribes" | "indigentTypes" | "athleteLevels",
    value: string
  ) => void
  onUpdate: (patch: Partial<CriteriaFilterPayload>) => void
}

export default function CriteriaPriorityBlock({
  filters,
  facets,
  onToggleSector,
  onChangeMatchMode,
  onToggleSubFilter,
  onUpdate,
}: CriteriaPriorityBlockProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-sm font-semibold text-foreground">
          Priority Sectors &amp; Special Circumstances
        </Label>

        {filters.prioritySectors.length > 1 && (
          <Tabs
            value={filters.priorityMatchMode}
            onValueChange={(val) => {
              if (val === "any" || val === "all") onChangeMatchMode(val)
            }}
          >
            <TabsList>
              <TabsTrigger value="any" className="text-xs px-3">
                Match ANY
              </TabsTrigger>
              <TabsTrigger value="all" className="text-xs px-3">
                Match ALL
              </TabsTrigger>
            </TabsList>
          </Tabs>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {PRIORITY_SECTOR_OPTIONS.map((sec) => {
          const active = filters.prioritySectors.includes(sec.key)
          const count = facets?.prioritySectors[sec.key] ?? 0
          return (
            <Button
              key={sec.key}
              type="button"
              variant={active ? "default" : "outline"}
              size="lg"
              onClick={() => onToggleSector(sec.key)}
              className={cn(
                "h-9 px-3.5 gap-2 text-sm transition-opacity",
                !active && count === 0 && "opacity-50 hover:opacity-100"
              )}
            >
              <span>{sec.label}</span>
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

      {filters.prioritySectors.includes("pwd") && (
        <Card size="sm" className="bg-muted/20">
          <CardHeader className="pb-1">
            <CardTitle className="font-sans text-xs font-semibold text-muted-foreground">
              Refine PWD Disability Type (optional)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            <div className="flex flex-wrap gap-2">
              {PWD_TYPE_OPTIONS.map((t) => (
                <Button
                  key={t}
                  type="button"
                  variant={filters.pwdTypes.includes(t) ? "default" : "outline"}
                  size="default"
                  onClick={() => onToggleSubFilter("pwdTypes", t)}
                  className="h-8 px-3 text-xs"
                >
                  {t}
                </Button>
              ))}
            </div>
            {filters.pwdTypes.includes("Others") && (
              <Input
                id="criteria-pwd-other"
                aria-label="Specify other PWD disability"
                placeholder="Specify disability (optional, e.g. Mobility Impairment)..."
                value={filters.pwdTypeOther}
                onChange={(e) => onUpdate({ pwdTypeOther: e.target.value })}
                className="h-8 text-xs max-w-sm bg-background"
              />
            )}
          </CardContent>
        </Card>
      )}

      {filters.prioritySectors.includes("ip") && (
        <Card size="sm" className="bg-muted/20">
          <CardHeader className="pb-1">
            <CardTitle className="font-sans text-xs font-semibold text-muted-foreground">
              Refine Indigenous Peoples Tribe (optional)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            <div className="flex flex-wrap gap-2">
              {IP_TRIBE_OPTIONS.map((tribe) => (
                <Button
                  key={tribe}
                  type="button"
                  variant={filters.ipTribes.includes(tribe) ? "default" : "outline"}
                  size="default"
                  onClick={() => onToggleSubFilter("ipTribes", tribe)}
                  className="h-8 px-3 text-xs"
                >
                  {tribe}
                </Button>
              ))}
            </div>
            {filters.ipTribes.includes("Others") && (
              <Input
                id="criteria-ip-other"
                aria-label="Specify other Indigenous Peoples tribe"
                placeholder="Specify IP tribe (optional, e.g. Badjao)..."
                value={filters.ipTribeOther}
                onChange={(e) => onUpdate({ ipTribeOther: e.target.value })}
                className="h-8 text-xs max-w-sm bg-background"
              />
            )}
          </CardContent>
        </Card>
      )}

      {filters.prioritySectors.includes("indigent") && (
        <Card size="sm" className="bg-muted/20">
          <CardHeader className="pb-1">
            <CardTitle className="font-sans text-xs font-semibold text-muted-foreground">
              Refine Indigent Verification Type (optional)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {INDIGENT_TYPE_OPTIONS.map((t) => (
              <Button
                key={t}
                type="button"
                variant={filters.indigentTypes.includes(t) ? "default" : "outline"}
                size="default"
                onClick={() => onToggleSubFilter("indigentTypes", t)}
                className="h-8 px-3 text-xs"
              >
                {t}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}

      {filters.prioritySectors.includes("athleteArtist") && (
        <Card size="sm" className="bg-muted/20">
          <CardHeader className="pb-1">
            <CardTitle className="font-sans text-xs font-semibold text-muted-foreground">
              Refine Competition Level (optional)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {ATHLETE_LEVEL_OPTIONS.map((lvl) => (
              <Button
                key={lvl}
                type="button"
                variant={filters.athleteLevels.includes(lvl) ? "default" : "outline"}
                size="default"
                onClick={() => onToggleSubFilter("athleteLevels", lvl)}
                className="h-8 px-3 text-xs"
              >
                {lvl}
              </Button>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
