import { useRef, useState } from "react"
import { toast } from "sonner"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Upload,
  FileText,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  X,
} from "lucide-react"
import { apiClient as api } from "@/lib/axios"
import { cn } from "@/lib/utils"
import type {
  FlaggedApplicationRecord,
  OfficialUploadRecord,
} from "../types/decisionSupport"
import MasterlistUploadDetailSheet from "./MasterlistUploadDetailSheet"
import MasterlistFlaggedTable from "./MasterlistFlaggedTable"

interface MasterlistCrossRefTabProps {
  uploads: OfficialUploadRecord[]
  flags: FlaggedApplicationRecord[]
  onRefresh: () => void
  onGoToCriteriaBuilder: () => void
}

const UPLOADS_PER_PAGE = 4

export default function MasterlistCrossRefTab({
  uploads,
  flags,
  onRefresh,
  onGoToCriteriaBuilder,
}: MasterlistCrossRefTabProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [programName, setProgramName] = useState("TES / CHED Official List")
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadsPage, setUploadsPage] = useState(1)
  const [inspectingUpload, setInspectingUpload] = useState<OfficialUploadRecord | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const totalScreenedRecords = uploads.reduce((sum, item) => sum + item.recordCount, 0)
  const totalUploadPages = Math.max(1, Math.ceil(uploads.length / UPLOADS_PER_PAGE))
  const safeUploadsPage = Math.min(uploadsPage, totalUploadPages)
  const visibleUploads = uploads.slice(
    (safeUploadsPage - 1) * UPLOADS_PER_PAGE,
    safeUploadsPage * UPLOADS_PER_PAGE
  )

  const handleUploadClick = () => {
    if (!isUploading) {
      fileInputRef.current?.click()
    }
  }

  const processFile = async (file: File) => {
    const formData = new FormData()
    formData.append("file", file)
    formData.append("scholarshipProgram", programName.trim() || "Official List")

    setIsUploading(true)
    setUploadError(null)
    try {
      const res = (await api.post("/decision-support/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })) as { upload?: { recordCount?: number }; flaggedCount?: number }

      const count = res?.upload?.recordCount ?? 0
      const flagged = res?.flaggedCount ?? 0
      toast.success(
        `Processed ${count.toLocaleString()} official records${
          flagged > 0
            ? ` · ${flagged} duplicate hold${flagged === 1 ? "" : "s"} detected`
            : " · 0 duplicates found"
        }.`
      )
      setUploadsPage(1)
      onRefresh()
    } catch (error: unknown) {
      const errObj = error as {
        response?: { status?: number; data?: { error?: string } }
      }
      const message =
        errObj?.response?.data?.error ||
        "Failed to process uploaded file. Please verify the CSV, Excel, or PDF format."
      setUploadError(message)
      toast.error(message)
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    await processFile(file)
  }

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    if (isUploading) return
    const file = event.dataTransfer.files?.[0]
    if (file) {
      await processFile(file)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left column: Upload + Paginated Recent Uploads */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          <Card className="border-border shadow-none">
            <CardHeader className="pb-4 border-b border-border/60">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-sans font-semibold flex items-center gap-2 text-foreground">
                  <Upload className="size-4 text-primary" />
                  Upload Official Masterlist
                </CardTitle>
                <Badge variant="outline" className="font-mono text-[11px] text-muted-foreground">
                  Duplicate-Safe
                </Badge>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Upload grantee lists (TES, CHED, UniFAST) to detect duplicate beneficiaries. Identical files are automatically rejected.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4 flex flex-col gap-4">
              {uploadError && (
                <div className="flex items-start justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive leading-relaxed">
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="size-4 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => setUploadError(null)}
                    aria-label="Dismiss upload error"
                    className="size-5 shrink-0 text-destructive hover:bg-destructive/15"
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="program-source" className="text-xs font-medium text-muted-foreground">
                  Scholarship Program Source
                </Label>
                <Input
                  id="program-source"
                  value={programName}
                  onChange={(e) => setProgramName(e.target.value)}
                  placeholder="e.g., TES 2025-2026, CHED TDP"
                  className="h-9 text-sm"
                />
              </div>

              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".csv, .pdf, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel, application/pdf"
                onChange={handleFileChange}
              />

              <div
                onClick={handleUploadClick}
                onDragOver={(e) => {
                  e.preventDefault()
                  setIsDragging(true)
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                role="button"
                tabIndex={0}
                aria-label="Drop or click to select official masterlist file"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    handleUploadClick()
                  }
                }}
                className={cn(
                  "border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-border bg-muted/20 hover:bg-muted/40 hover:border-primary/40"
                )}
              >
                <div className="size-10 rounded-lg bg-muted flex items-center justify-center text-primary mb-3">
                  <Upload className="size-5" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  {isDragging ? "Drop file to cross-reference" : "Drop masterlist here or click to browse"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Supports CSV, Excel (.xlsx), or TES-format PDF
                </p>
              </div>

              <Button className="w-full" onClick={handleUploadClick} disabled={isUploading}>
                <Upload data-icon="inline-start" />
                {isUploading ? "Processing & Cross-Referencing..." : "Select Masterlist File"}
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border shadow-none gap-0 py-0">
            <CardHeader className="px-4 py-3.5 border-b border-border/60">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-base font-sans font-semibold text-foreground">
                  Recent Uploads
                </CardTitle>
                <Badge variant="secondary" className="font-mono text-[11px] tabular-nums">
                  {totalScreenedRecords.toLocaleString()} records
                </Badge>
              </div>
              <CardDescription className="text-xs">
                Click any masterlist to inspect records or remove an upload.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-3.5 flex flex-col gap-2">
              {uploads.length === 0 ? (
                <div className="py-6 px-3 text-center flex flex-col items-center gap-1.5">
                  <FileText className="size-5 text-muted-foreground/60" />
                  <p className="text-xs font-medium text-foreground">No lists uploaded yet</p>
                  <p className="text-xs text-muted-foreground">
                    Uploaded lists stay logged here with duplicate protection.
                  </p>
                </div>
              ) : (
                visibleUploads.map((upload) => (
                  <button
                    key={upload.id}
                    type="button"
                    onClick={() => setInspectingUpload(upload)}
                    className="group w-full text-left flex items-center justify-between p-3 rounded-lg border border-border bg-background gap-3 transition-colors hover:border-primary/40 hover:bg-card cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-8 rounded-md bg-secondary flex items-center justify-center shrink-0">
                        <FileText className="size-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors"
                          title={upload.fileName}
                        >
                          {upload.fileName}
                        </p>
                        <p className="text-xs text-muted-foreground font-mono tabular-nums">
                          {new Date(upload.uploadDate).toLocaleDateString()} ·{" "}
                          {upload.recordCount.toLocaleString()} records
                          {(upload.flaggedCount ?? 0) > 0 && (
                            <span className="text-destructive font-semibold">
                              {" "}
                              · {upload.flaggedCount} hold{upload.flaggedCount === 1 ? "" : "s"}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary shrink-0 transition-colors" />
                  </button>
                ))
              )}
            </CardContent>

            {uploads.length > UPLOADS_PER_PAGE && (
              <div className="px-4 py-2.5 border-t border-border/70 bg-background flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">
                  Page {safeUploadsPage} / {totalUploadPages}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    disabled={safeUploadsPage <= 1}
                    onClick={() => setUploadsPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous uploads page"
                    className="size-7 bg-card"
                  >
                    <ChevronLeft className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-xs"
                    disabled={safeUploadsPage >= totalUploadPages}
                    onClick={() => setUploadsPage((p) => Math.min(totalUploadPages, p + 1))}
                    aria-label="Next uploads page"
                    className="size-7 bg-card"
                  >
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Right column: Flagged Applications with pinned Applicant & View columns */}
        <Card className="xl:col-span-8 border-border shadow-none gap-0 py-0 flex flex-col overflow-hidden">
          <CardHeader className="px-5 py-4 border-b border-border/60 bg-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <CardTitle className="text-base font-sans font-semibold flex items-center gap-2 text-foreground">
                  {flags.length > 0 ? (
                    <AlertTriangle className="size-4 text-destructive" />
                  ) : (
                    <ShieldCheck className="size-4 text-primary" />
                  )}
                  Flagged Applications
                </CardTitle>
                <CardDescription className="text-xs">
                  Applicants matching uploaded official masterlists are automatically held out of exported scholarship lists pending manual review.
                </CardDescription>
              </div>
              <Badge
                variant={flags.length > 0 ? "destructive" : "secondary"}
                className={cn(
                  "font-mono text-xs w-fit shrink-0 tabular-nums",
                  flags.length > 0 && "bg-destructive/10 text-destructive border-destructive/20"
                )}
              >
                {flags.length > 0
                  ? `${flags.length} duplicate hold${flags.length === 1 ? "" : "s"}`
                  : "0 duplicate holds"}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="p-0 flex-1 flex flex-col">
            {flags.length === 0 ? (
              <div className="py-14 px-6 flex flex-col items-center justify-center text-center gap-4">
                <div className="size-12 rounded-xl bg-secondary flex items-center justify-center text-secondary-foreground">
                  <ShieldCheck className="size-6" />
                </div>
                <div className="flex flex-col gap-1 max-w-md">
                  <h3 className="text-base font-sans font-semibold text-foreground">
                    {uploads.length > 0
                      ? "All clear — no duplicate beneficiaries detected"
                      : "Ready to screen applicants against official lists"}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {uploads.length > 0
                      ? `All ${totalScreenedRecords.toLocaleString()} official records across ${uploads.length} uploaded masterlist${uploads.length === 1 ? "" : "s"} were checked. Every qualified applicant is cleared for criteria filtering and export.`
                      : "Upload a TES, CHED, or UniFAST masterlist on the left to catch duplicate grantees — or continue directly to Step 2 to filter and export your Annex 1 list."}
                  </p>
                </div>

                <Button type="button" variant="outline" size="sm" onClick={onGoToCriteriaBuilder}>
                  Continue to Step 2
                  <ArrowRight data-icon="inline-end" />
                </Button>
              </div>
            ) : (
              <MasterlistFlaggedTable flags={flags} />
            )}
          </CardContent>
        </Card>
      </div>

      <MasterlistUploadDetailSheet
        upload={inspectingUpload}
        open={inspectingUpload !== null}
        onOpenChange={(open) => {
          if (!open) setInspectingUpload(null)
        }}
        onDeleted={onRefresh}
      />
    </div>
  )
}
