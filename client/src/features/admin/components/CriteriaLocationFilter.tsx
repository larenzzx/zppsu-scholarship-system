import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useLocations } from "@/features/application/hooks/useLocations"
import type { CriteriaFilterPayload } from "../types/criteriaList"

interface CriteriaLocationFilterProps {
  filters: CriteriaFilterPayload
  onUpdate: (patch: Partial<CriteriaFilterPayload>) => void
}

const SELECT_CLASS =
  "h-9 w-full rounded-md border border-input bg-background px-2.5 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-muted/50 disabled:text-muted-foreground"

export default function CriteriaLocationFilter({
  filters,
  onUpdate,
}: CriteriaLocationFilterProps) {
  const { regions, provinces, cities, barangays } = useLocations(
    filters.region,
    filters.province,
    filters.municipality
  )

  const hasAddressFilter = Boolean(
    filters.region || filters.province || filters.municipality || filters.barangay || filters.zipCode
  )
  const isNcr = filters.region === "NCR"

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 min-h-5">
        <Label className="text-xs font-medium text-muted-foreground">
          Address Location (all optional)
        </Label>
        {hasAddressFilter && (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={() =>
              onUpdate({
                region: "",
                province: "",
                municipality: "",
                barangay: "",
                zipCode: "",
              })
            }
            className="h-auto p-0 text-xs"
          >
            Clear Address
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="criteria-region" className="text-xs font-medium text-muted-foreground">
            Region
          </Label>
          <select
            id="criteria-region"
            value={filters.region}
            onChange={(e) =>
              onUpdate({
                region: e.target.value,
                province: "",
                municipality: "",
                barangay: "",
              })
            }
            className={SELECT_CLASS}
          >
            <option value="">All Regions</option>
            {regions.map((r) => (
              <option key={r.code} value={r.name}>
                {r.region_name && r.region_name !== r.name
                  ? `${r.region_name} - ${r.name}`
                  : r.name}
              </option>
            ))}
          </select>
        </div>

        {!isNcr && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="criteria-province" className="text-xs font-medium text-muted-foreground">
              Province
            </Label>
            <select
              id="criteria-province"
              value={filters.province}
              disabled={!filters.region}
              onChange={(e) =>
                onUpdate({
                  province: e.target.value,
                  municipality: "",
                  barangay: "",
                })
              }
              className={SELECT_CLASS}
            >
              <option value="">All Provinces</option>
              {provinces.map((p) => (
                <option key={p.code} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="criteria-municipality" className="text-xs font-medium text-muted-foreground">
            Municipality / City
          </Label>
          <select
            id="criteria-municipality"
            value={filters.municipality}
            disabled={!filters.region}
            onChange={(e) =>
              onUpdate({
                municipality: e.target.value,
                barangay: "",
              })
            }
            className={SELECT_CLASS}
          >
            <option value="">All Cities / Municipalities</option>
            {cities.map((c) => (
              <option key={c.code} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="criteria-barangay" className="text-xs font-medium text-muted-foreground">
            Barangay
          </Label>
          <select
            id="criteria-barangay"
            value={filters.barangay}
            disabled={!filters.municipality}
            onChange={(e) => onUpdate({ barangay: e.target.value })}
            className={SELECT_CLASS}
          >
            <option value="">All Barangays</option>
            {barangays.map((b) => (
              <option key={b.code} value={b.name}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="criteria-zip" className="text-xs font-medium text-muted-foreground">
            ZIP Code
          </Label>
          <Input
            id="criteria-zip"
            inputMode="numeric"
            maxLength={4}
            placeholder="e.g. 7000"
            value={filters.zipCode}
            onChange={(e) =>
              onUpdate({ zipCode: e.target.value.replace(/\D/g, "").slice(0, 4) })
            }
            className="h-9 font-mono text-sm"
          />
        </div>
      </div>
    </div>
  )
}
