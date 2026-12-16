import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { Award, History } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/StatusBadge"
import { apiClient } from "@/lib/axios"
import { semesterLabel } from "../constants/schoolCycle"

interface HistoryRecord {
  referenceNumber: string
  schoolYear: string
  semester: string
  status: string
  createdAt: string
  matchedBy: "Student ID" | "Name + birthdate"
}

interface HistoryAward {
  listId: number
  programName: string
  schoolYear: string
  semester: string
  listStatus: string
  referenceNumber: string
  isCurrentApplication: boolean
}

interface HistoryResponse {
  records: HistoryRecord[]
  awards: HistoryAward[]
}

/** P1-3: the applicant's other applications and awards, so a new term does not start from zero. */
export default function PreviousRecordsCard({ referenceNumber }: { referenceNumber: string }) {
  // Generated lists are admin-only, so staff don't get the link
  const isAdmin = localStorage.getItem("userRole")?.toLowerCase() === "admin"
  const [data, setData] = useState<HistoryResponse | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    apiClient
      .get(`/applications/${referenceNumber}/history`)
      .then((res) => {
        // Guard the shape so an unexpected response shows "no records" instead of crashing the page
        const body = res as unknown as Partial<HistoryResponse>
        setData({ records: body.records ?? [], awards: body.awards ?? [] })
      })
      .catch((error) => {
        console.error("Failed to load applicant history", error)
        setFailed(true)
      })
  }, [referenceNumber])

  const isEmpty = data !== null && data.records.length === 0 && data.awards.length === 0

  return (
    <Card className="shadow-sm border-border lg:col-span-2">
      <CardHeader className="bg-muted/30 pb-4 border-b border-border">
        <CardTitle className="text-base flex items-center gap-2">
          <History className="w-4 h-4 text-primary" /> Previous Records
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5 flex flex-col gap-4">
        {failed ? (
          <p role="alert" className="text-sm text-destructive">Unable to load previous records.</p>
        ) : !data ? (
          <Skeleton className="h-12 w-full" />
        ) : isEmpty ? (
          <p className="text-sm text-muted-foreground">
            No earlier applications or awards found. Records are matched by student ID, or by name
            and birthdate when a student ID is missing.
          </p>
        ) : (
          <>
            {data.awards.length > 0 && (
              <ul className="flex flex-col gap-2">
                {data.awards.map((award) => (
                  <li
                    key={`${award.listId}-${award.referenceNumber}`}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm"
                  >
                    <Award className="size-4 text-primary" aria-hidden="true" />
                    <span className="font-semibold text-foreground">Awarded: {award.programName}</span>
                    <span className="text-muted-foreground">
                      SY {award.schoolYear}, {semesterLabel(award.semester)}
                      {award.isCurrentApplication ? " (this application)" : ""}
                    </span>
                    {isAdmin && (
                      <Link
                        to={`/admin/generated-lists/${award.listId}`}
                        className="ml-auto text-xs font-medium text-primary underline-offset-4 hover:underline"
                      >
                        View list
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {data.records.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                      <th className="pb-2 pr-4 font-medium">Reference no.</th>
                      <th className="pb-2 pr-4 font-medium">School cycle</th>
                      <th className="pb-2 pr-4 font-medium">Status</th>
                      <th className="pb-2 font-medium">Matched by</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.records.map((record) => (
                      <tr key={record.referenceNumber}>
                        <td className="py-2 pr-4">
                          <Link
                            to={`/admin/applications/${record.referenceNumber}`}
                            className="font-mono text-primary underline-offset-4 hover:underline"
                          >
                            {record.referenceNumber}
                          </Link>
                        </td>
                        <td className="py-2 pr-4">SY {record.schoolYear}, {semesterLabel(record.semester)}</td>
                        <td className="py-2 pr-4"><StatusBadge status={record.status} /></td>
                        <td className="py-2">
                          <Badge variant={record.matchedBy === "Student ID" ? "secondary" : "outline"}>
                            {record.matchedBy}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
