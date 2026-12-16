import { useCallback, useEffect, useState } from "react"
import axios from "axios"
import { Link, useNavigate, useParams } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { apiClient } from "@/lib/axios"
import GeneratedListHeader, { type ListExportFormat } from "../components/GeneratedListHeader"
import GeneratedListTable from "../components/GeneratedListTable"
import PrintableGeneratedList from "../components/PrintableGeneratedList"
import { printApplication } from "@/features/shared/utils/printApplication"
import { triggerBlobDownload } from "../utils/download"
import type { GeneratedListDetail, GeneratedListEntry, ListDecision } from "../types/generatedList"

const errorMessage = (error: unknown, fallback: string) =>
  (axios.isAxiosError(error) && typeof error.response?.data?.message === "string"
    ? error.response.data.message
    : undefined) ?? fallback

export default function GeneratedListDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [list, setList] = useState<GeneratedListDetail | null>(null)
  const [loadError, setLoadError] = useState<string>()
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  const fetchList = useCallback(async () => {
    try {
      const res = (await apiClient.get(`/generated-lists/${id}`)) as { list: GeneratedListDetail }
      setList(res.list)
    } catch (error) {
      setLoadError(errorMessage(error, "Unable to load this list."))
    }
  }, [id])

  useEffect(() => {
    const loadInitial = async () => {
      await fetchList()
    }
    loadInitial()
  }, [fetchList])

  if (loadError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Link to="/admin/generated-lists" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
          <ArrowLeft className="size-4" /> Generated Lists
        </Link>
        <p role="alert" className="text-sm text-destructive">{loadError}</p>
      </div>
    )
  }

  if (!list) {
    return (
      <div className="flex flex-col gap-4" aria-busy="true">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  const awardedCount = list.entries.filter((e) => e.decision === "Awarded").length
  const pendingCount = list.entries.filter((e) => e.decision === "Pending").length
  const slots = list.program.slots

  const handleDecisionChange = async (entry: GeneratedListEntry, decision: ListDecision) => {
    setUpdatingId(entry.id)
    try {
      await apiClient.patch(`/generated-lists/${list.id}/entries/${entry.id}`, { decision })
      const entries = list.entries.map((e) => (e.id === entry.id ? { ...e, decision } : e))
      setList({ ...list, entries })
      const awarded = entries.filter((e) => e.decision === "Awarded").length
      if (decision === "Awarded" && slots !== null && awarded > slots) {
        toast.warning(`${awarded} awarded, which is more than the ${slots} slots of this program.`)
      } else {
        toast.success(`${entry.snapshot.fullName}: ${decision}.`)
      }
    } catch (error) {
      toast.error(errorMessage(error, "Unable to save the decision."))
    } finally {
      setUpdatingId(null)
    }
  }

  const handleExport = async (format: ListExportFormat) => {
    setBusyAction(`export-${format}`)
    try {
      const data = (await apiClient.get(`/generated-lists/${list.id}/export`, {
        params: { format },
        responseType: "blob",
      })) as BlobPart
      const base = list.title.replace(/[^\w-]+/g, "_").replace(/_+/g, "_")
      const fileName = format === "annex1" ? `TES_Annex_1_${base}.xlsm` : `${base}.${format}`
      triggerBlobDownload(data, fileName)
      toast.success(`Downloaded ${fileName}.`)
    } catch (error) {
      // Blob responses carry the JSON error as a Blob
      const blob = axios.isAxiosError(error) ? error.response?.data : undefined
      const message = blob instanceof Blob ? (JSON.parse(await blob.text()) as { message?: string }).message : undefined
      toast.error(message ?? "Export failed.")
    } finally {
      setBusyAction(null)
    }
  }

  const handlePrint = () => {
    apiClient.post("/audit/event", { action: "LIST_PRINT", targetDoc: list.title, notes: `Printed list #${list.id}` }).catch(console.error)
    printApplication()
  }

  const handleFinalize = async () => {
    setBusyAction("finalize")
    try {
      await apiClient.post(`/generated-lists/${list.id}/finalize`)
      toast.success("List finalized. Decisions are now locked.")
      await fetchList()
    } catch (error) {
      toast.error(errorMessage(error, "Unable to finalize the list."))
    } finally {
      setBusyAction(null)
    }
  }

  const handleDelete = async () => {
    setBusyAction("delete")
    try {
      await apiClient.delete(`/generated-lists/${list.id}`)
      toast.success("List deleted.")
      navigate("/admin/generated-lists")
    } catch (error) {
      toast.error(errorMessage(error, "Unable to delete the list."))
      setBusyAction(null)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Link to="/admin/generated-lists" className="inline-flex w-fit items-center gap-1 text-sm text-primary hover:underline">
        <ArrowLeft className="size-4" /> Generated Lists
      </Link>

      <GeneratedListHeader
        list={list}
        awardedCount={awardedCount}
        pendingCount={pendingCount}
        busyAction={busyAction}
        onExport={handleExport}
        onPrint={handlePrint}
        onFinalize={handleFinalize}
        onDelete={handleDelete}
      />

      <Card className="gap-0 py-0">
        <CardHeader className="border-b px-4 py-3 text-xs text-muted-foreground">
          Ranked by SAW score (0–100). Ties go to lower income, then better GWA, then earlier submission.
          {slots ? ` The top ${slots} rows (the program's slots) are highlighted.` : " Set slots on the program to highlight the top rows."}
          {" "}Expand a row to see how its score was computed.
        </CardHeader>
        <CardContent className="p-0">
          <GeneratedListTable
            entries={list.entries}
            slots={slots}
            isFinalized={list.status === "Finalized"}
            updatingId={updatingId}
            onDecisionChange={handleDecisionChange}
          />
        </CardContent>
      </Card>

      <PrintableGeneratedList list={list} />
    </div>
  )
}
