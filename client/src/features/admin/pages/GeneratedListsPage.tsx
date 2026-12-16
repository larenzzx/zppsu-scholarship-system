import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { ListOrdered } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { apiClient } from "@/lib/axios"
import { semesterLabel } from "../constants/schoolCycle"
import type { GeneratedListSummary } from "../types/generatedList"

const ALL = "all"

const FilterSelect = ({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string
  label: string
  value: string
  options: Array<{ label: string; value: string }>
  onChange: (value: string) => void
}) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
      {label}
    </label>
    <Select items={options} value={value} onValueChange={(v) => v && onChange(v)}>
      <SelectTrigger id={id} className="data-[size=default]:h-10 min-w-[220px] text-sm">
        <SelectValue>{options.find((o) => o.value === value)?.label}</SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        <SelectGroup>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value} className="text-sm">
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  </div>
)

export default function GeneratedListsPage() {
  const [lists, setLists] = useState<GeneratedListSummary[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [programFilter, setProgramFilter] = useState(ALL)
  const [yearFilter, setYearFilter] = useState(ALL)

  useEffect(() => {
    apiClient
      .get("/generated-lists")
      .then((res) => setLists((res as unknown as { lists: GeneratedListSummary[] }).lists))
      .catch((error) => {
        console.error("Failed to load generated lists", error)
        toast.error("Unable to load generated lists.")
      })
      .finally(() => setIsLoading(false))
  }, [])

  // Filtering happens client-side: the full set of lists is small (a few per program per term)
  const programOptions = useMemo(() => {
    const names = new Map(lists.map((l) => [String(l.program.id), l.program.name]))
    return [{ label: "All programs", value: ALL }, ...[...names].map(([value, label]) => ({ label, value }))]
  }, [lists])
  const yearOptions = useMemo(() => {
    const years = [...new Set(lists.map((l) => l.schoolYear))].sort().reverse()
    return [{ label: "All school years", value: ALL }, ...years.map((y) => ({ label: `SY ${y}`, value: y }))]
  }, [lists])

  const visible = lists.filter(
    (l) =>
      (programFilter === ALL || String(l.program.id) === programFilter) &&
      (yearFilter === ALL || l.schoolYear === yearFilter)
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-serif font-bold tracking-tight text-foreground">Generated Lists</h1>
        <p className="text-sm text-muted-foreground">
          Saved, ranked decision support lists per scholarship program and school cycle. Open a list
          to record award decisions, finalize it and export it.
        </p>
      </div>

      <Card className="gap-0 py-0">
        <CardHeader className="border-b px-4 py-3.5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap gap-3">
              <FilterSelect id="gl-program" label="Program" value={programFilter} options={programOptions} onChange={setProgramFilter} />
              <FilterSelect id="gl-year" label="School year" value={yearFilter} options={yearOptions} onChange={setYearFilter} />
            </div>
            <Link to="/admin/decision-support" className={buttonVariants({ variant: "outline", size: "lg", className: "h-9 px-3.5" })}>
              <ListOrdered data-icon="inline-start" />
              Generate a new list
            </Link>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col gap-2 p-4" aria-busy="true">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : visible.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <ListOrdered className="size-8 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm font-medium text-foreground">
                {lists.length === 0 ? "No lists generated yet" : "No lists match these filters"}
              </p>
              <p className="text-xs text-muted-foreground">
                In Decision Support, choose a program, set the filters and click Save &amp; Generate List.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">List</TableHead>
                  <TableHead>School cycle</TableHead>
                  <TableHead className="text-center">Applicants</TableHead>
                  <TableHead className="text-center">Awarded / Slots</TableHead>
                  <TableHead>Generated by</TableHead>
                  <TableHead>Generated</TableHead>
                  <TableHead className="pr-4">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((list) => (
                  <TableRow key={list.id}>
                    <TableCell className="pl-4 max-w-[340px]">
                      <Link
                        to={`/admin/generated-lists/${list.id}`}
                        className="font-medium text-primary underline-offset-4 hover:underline whitespace-normal"
                      >
                        {list.program.name}
                      </Link>
                      <span className="ml-1.5 font-mono text-xs text-muted-foreground">#{list.id}</span>
                    </TableCell>
                    <TableCell className="text-sm">
                      SY {list.schoolYear}, {semesterLabel(list.semester)}
                    </TableCell>
                    <TableCell className="text-center font-mono tabular-nums">{list._count.entries}</TableCell>
                    <TableCell className="text-center font-mono tabular-nums">
                      {list.awardedCount} / {list.program.slots ?? "—"}
                    </TableCell>
                    <TableCell className="text-sm">{list.generatedBy?.name ?? list.generatedBy?.email ?? "—"}</TableCell>
                    <TableCell className="text-sm font-mono tabular-nums">
                      {new Date(list.generatedAt).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}
                    </TableCell>
                    <TableCell className="pr-4">
                      <Badge variant={list.status === "Finalized" ? "default" : "secondary"}>{list.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
