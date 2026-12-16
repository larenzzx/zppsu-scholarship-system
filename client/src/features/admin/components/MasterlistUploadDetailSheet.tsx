import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Fingerprint,
  Search,
  Trash2,
} from "lucide-react"
import { apiClient as api } from "@/lib/axios"
import type { OfficialUploadRecord, UploadRecordsResponse } from "../types/decisionSupport"

type ScreeningFilter = "all" | "flagged" | "clear"

interface MasterlistUploadDetailSheetProps {
  upload: OfficialUploadRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeleted: () => void
}

const PAGE_SIZE = 15

export default function MasterlistUploadDetailSheet({
  upload,
  open,
  onOpenChange,
  onDeleted,
}: MasterlistUploadDetailSheetProps) {
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState<ScreeningFilter>("all")
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [data, setData] = useState<UploadRecordsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    setPage(1)
    setFilter("all")
    setSearch("")
    setDebouncedSearch("")
    setConfirmDelete(false)
  }, [upload?.id, open])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 200)
    return () => window.clearTimeout(timer)
  }, [search])

  const fetchRecords = useCallback(async () => {
    if (!upload || !open) return
    setIsLoading(true)
    try {
      const res = (await api.get(`/decision-support/uploads/${upload.id}/records`, {
        params: {
          page,
          limit: PAGE_SIZE,
          search: debouncedSearch || undefined,
          filter,
        },
      })) as UploadRecordsResponse
      setData(res)
    } catch (error) {
      console.error("Failed to load upload details", error)
      toast.error("Unable to load records for this uploaded masterlist.")
    } finally {
      setIsLoading(false)
    }
  }, [upload, open, page, debouncedSearch, filter])

  useEffect(() => {
    fetchRecords()
  }, [fetchRecords])

  const handleDelete = async () => {
    if (!upload) return
    setIsDeleting(true)
    try {
      const res = (await api.delete(`/decision-support/uploads/${upload.id}`)) as {
        message?: string
      }
      toast.success(res?.message || `Removed "${upload.fileName}".`)
      onOpenChange(false)
      onDeleted()
    } catch (error) {
      console.error("Failed to delete upload", error)
      toast.error("Failed to delete upload record.")
    } finally {
      setIsDeleting(false)
      setConfirmDelete(false)
    }
  }

  const meta = data?.upload ?? upload
  const total = data?.total ?? 0
  const totalPages = data?.totalPages ?? 1
  const totalUploaded = meta?.recordCount ?? 0
  const flaggedCount = meta?.flaggedCount ?? 0
  const clearCount = Math.max(0, totalUploaded - flaggedCount)
  const startRow = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const endRow = Math.min(page * PAGE_SIZE, total)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="data-[side=right]:w-full data-[side=right]:sm:max-w-3xl p-0 flex flex-col gap-0 overflow-hidden"
      >
        <SheetHeader className="px-6 py-5 border-b border-border bg-card gap-2">
          <div className="flex items-start gap-3 pr-8">
            <div className="size-9 rounded-lg bg-secondary flex items-center justify-center text-primary shrink-0 mt-0.5">
              <FileText className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <SheetTitle className="font-sans text-base font-semibold text-foreground break-words leading-snug">
                {meta?.fileName || "Masterlist Details"}
              </SheetTitle>
              <SheetDescription className="text-xs mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Uploaded{" "}
                  {meta?.uploadDate
                    ? new Date(meta.uploadDate).toLocaleString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "—"}
                </span>
                {meta?.programName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-foreground font-medium">{meta.programName}</span>
                  </>
                )}
                {meta?.fileHashShort && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      className="inline-flex items-center gap-1 font-mono text-[11px]"
                      title="SHA-256 duplicate protection fingerprint"
                    >
                      <Fingerprint className="size-3" />
                      {meta.fileHashShort}
                    </span>
                  </>
                )}
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Filter tabs + search bar */}
        <div className="px-6 py-3.5 border-b border-border/70 bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Tabs
            value={filter}
            onValueChange={(val) => {
              if (val === "all" || val === "flagged" || val === "clear") {
                setFilter(val)
                setPage(1)
              }
            }}
          >
            <TabsList className="h-9">
              <TabsTrigger value="all" className="text-xs px-3 gap-1.5">
                All
                <span className="font-mono text-[11px] opacity-75 tabular-nums">
                  {totalUploaded.toLocaleString()}
                </span>
              </TabsTrigger>
              <TabsTrigger value="flagged" className="text-xs px-3 gap-1.5">
                <span
                  className="size-1.5 rounded-full bg-destructive shrink-0"
                  aria-hidden="true"
                />
                Flagged
                <span className="font-mono text-[11px] opacity-80 tabular-nums">
                  {flaggedCount}
                </span>
              </TabsTrigger>
              <TabsTrigger value="clear" className="text-xs px-3 gap-1.5">
                No Conflict
                <span className="font-mono text-[11px] opacity-75 tabular-nums">
                  {clearCount.toLocaleString()}
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, Award No., or App ID..."
              className="pl-8 h-9 text-xs bg-card"
            />
          </div>
        </div>

        {/* Paginated records table */}
        <div className="table-scrollbar flex-1 min-h-0 overflow-auto bg-card">
          {isLoading ? (
            <div className="p-6 flex flex-col gap-2.5">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-10 w-full rounded-md" />
              ))}
            </div>
          ) : !data || data.records.length === 0 ? (
            <div className="py-16 px-6 text-center flex flex-col items-center gap-2">
              <p className="text-sm font-medium text-foreground">
                {filter === "flagged"
                  ? "No flagged duplicate matches found"
                  : debouncedSearch
                    ? `No records matching "${debouncedSearch}"`
                    : "No scholar records stored for this upload"}
              </p>
              <p className="text-xs text-muted-foreground max-w-sm">
                {filter === "flagged" && debouncedSearch
                  ? "Try clearing your search or switching back to All records."
                  : filter === "flagged"
                    ? "None of the scholars in this uploaded list matched any pending applicant."
                    : "Try adjusting your search query."}
              </p>
              {(filter !== "all" || search) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFilter("all")
                    setSearch("")
                    setPage(1)
                  }}
                  className="mt-1 h-8 px-3 text-xs"
                >
                  Show All Records
                </Button>
              )}
            </div>
          ) : (
            <table className="w-full caption-bottom text-sm border-separate border-spacing-0">
              <TableHeader>
                <TableRow className="hover:bg-transparent border-0">
                  <TableHead className="sticky top-0 z-10 bg-background border-b border-border pl-6 pr-2 py-3 w-12 font-mono text-[11px] font-semibold text-muted-foreground">
                    #
                  </TableHead>
                  <TableHead className="sticky top-0 z-10 bg-background border-b border-border px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Scholar Name
                  </TableHead>
                  <TableHead className="sticky top-0 z-10 bg-background border-b border-border px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Award / Ref No.
                  </TableHead>
                  <TableHead className="sticky top-0 z-10 bg-background border-b border-border pl-3 pr-6 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Screening
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.records.map((rec, idx) => {
                  const rowNum = (page - 1) * PAGE_SIZE + idx + 1
                  const match = rec.matchedApplications[0]
                  return (
                    <TableRow
                      key={rec.id}
                      className="group bg-card hover:bg-background border-0 transition-colors"
                    >
                      <TableCell className="pl-6 pr-2 py-3 font-mono text-xs text-muted-foreground tabular-nums border-b border-border/60 group-last:border-b-0">
                        {rowNum}
                      </TableCell>
                      <TableCell className="px-3 py-3 border-b border-border/60 group-last:border-b-0">
                        <div className="flex flex-col leading-snug">
                          <span className="text-sm font-medium text-foreground">
                            {rec.lastName}, {rec.firstName}
                            {rec.middleName ? ` ${rec.middleName}` : ""}
                          </span>
                          {rec.studentId && (
                            <span className="text-[11px] font-mono text-muted-foreground/85">
                              {rec.studentId}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-3 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap border-b border-border/60 group-last:border-b-0">
                        {rec.listReference || rec.scholarshipProgram}
                      </TableCell>
                      <TableCell className="pl-3 pr-6 py-3 text-right whitespace-nowrap border-b border-border/60 group-last:border-b-0">
                        {match ? (
                          <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={
                              <Link
                                to={`/admin/applications/${match.referenceNumber || match.id}`}
                              />
                            }
                            className="h-7 px-2.5 text-xs bg-card border-destructive/30 text-destructive hover:bg-destructive/10"
                          >
                            <span
                              className="size-1.5 rounded-full bg-destructive shrink-0"
                              aria-hidden="true"
                            />
                            {match.referenceNumber}
                            <ExternalLink data-icon="inline-end" className="size-3" />
                          </Button>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-[11px] font-normal text-muted-foreground border-border/80"
                          >
                            Cleared
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </table>
          )}
        </div>

        {/* Clean single-row footer: Count + Pagination + Safe Delete */}
        <SheetFooter className="px-6 py-3.5 border-t border-border bg-background flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono tabular-nums text-muted-foreground">
              {total > 0 ? `${startRow}–${endRow} of ${total.toLocaleString()}` : "0 records"}
            </span>
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-2.5 text-xs bg-card"
                >
                  <ChevronLeft className="size-3.5" />
                  Prev
                </Button>
                <span className="text-xs font-mono tabular-nums text-muted-foreground px-1">
                  {page} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages || isLoading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 px-2.5 text-xs bg-card"
                >
                  Next
                  <ChevronRight className="size-3.5" />
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {confirmDelete ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isDeleting}
                  onClick={() => setConfirmDelete(false)}
                  className="h-8 px-2.5 text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={isDeleting}
                  onClick={handleDelete}
                  className="h-8 px-3 text-xs"
                >
                  {isDeleting ? "Removing..." : "Confirm Delete"}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmDelete(true)}
                className="h-8 px-3 text-xs text-destructive border-destructive/25 hover:bg-destructive/10 bg-card"
              >
                <Trash2 data-icon="inline-start" className="size-3.5" />
                Remove Upload
              </Button>
            )}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
