import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

// Mirrors server/src/services/masterlistMatcher.ts buildMatchReason: "<reason> | Confidence: <label>"
const CONFIDENCE_HELP: Record<string, { tone: "destructive" | "secondary" | "outline"; help: string }> = {
  "Exact (ID)": { tone: "destructive", help: "Same student ID as the official list. Almost certainly the same scholar." },
  "Name + MI": { tone: "secondary", help: "Same last name, first name and middle initial (accents ignored). Very likely the same person." },
  "Name only – review": {
    tone: "outline",
    help: "Same last and first name, but a middle initial is missing on one side. Check before deciding.",
  },
}

const splitMatchReason = (reason: string): { text: string; confidence: string | null } => {
  const [text, confidence] = reason.split(" | Confidence: ")
  return { text, confidence: confidence ?? null }
}

/** Match reason plus a confidence badge, so admins see which duplicate holds need a closer look. */
export default function MatchConfidenceBadge({ reason }: { reason: string }) {
  const { text, confidence } = splitMatchReason(reason)
  const meta = confidence ? CONFIDENCE_HELP[confidence] : undefined
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span>{text}</span>
      {confidence && (
        <Tooltip>
          <TooltipTrigger
            render={
              <Badge variant={meta?.tone ?? "outline"} className="cursor-help" aria-label={`Match confidence: ${confidence}. ${meta?.help ?? ""}`} />
            }
          >
            {confidence}
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">{meta?.help ?? "Match confidence"}</TooltipContent>
        </Tooltip>
      )}
    </span>
  )
}
