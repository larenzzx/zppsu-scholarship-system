import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Bookmark, Check, Plus, Trash2, X } from "lucide-react"
import { BUILT_IN_QUICK_VIEWS } from "../constants/criteriaCatalog"
import type { SavedCriteriaView } from "../types/criteriaList"

interface CriteriaQuickViewsBarProps {
  savedViews: ReadonlyArray<SavedCriteriaView>
  activeViewId: string | null
  onApplyView: (view: SavedCriteriaView) => void
  onSaveCurrentView: (name: string) => void
  onDeleteSavedView: (id: string) => void
}

export default function CriteriaQuickViewsBar({
  savedViews,
  activeViewId,
  onApplyView,
  onSaveCurrentView,
  onDeleteSavedView,
}: CriteriaQuickViewsBarProps) {
  const [isSavingView, setIsSavingView] = useState(false)
  const [newViewName, setNewViewName] = useState("")

  const handleSaveSubmit = () => {
    const trimmed = newViewName.trim()
    if (!trimmed) return
    onSaveCurrentView(trimmed)
    setNewViewName("")
    setIsSavingView(false)
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <Label className="text-xs font-mono text-muted-foreground gap-1.5 mr-1">
        <Bookmark className="size-3.5" />
        Quick Lists
      </Label>

      {BUILT_IN_QUICK_VIEWS.map((view) => (
        <Tooltip key={view.id}>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant={activeViewId === view.id ? "secondary" : "outline"}
                size="default"
                onClick={() => onApplyView(view)}
                className="h-8 px-3 text-xs font-medium"
              />
            }
          >
            {view.name}
          </TooltipTrigger>
          {view.description && <TooltipContent>{view.description}</TooltipContent>}
        </Tooltip>
      ))}

      {savedViews.map((view) => (
        <div key={view.id} className="inline-flex items-center">
          <Button
            type="button"
            variant={activeViewId === view.id ? "secondary" : "outline"}
            size="default"
            onClick={() => onApplyView(view)}
            className="h-8 rounded-r-none border-r-0 px-3 text-xs font-medium"
          >
            {view.name}
          </Button>
          <Button
            type="button"
            variant={activeViewId === view.id ? "secondary" : "outline"}
            size="icon"
            onClick={() => onDeleteSavedView(view.id)}
            aria-label={`Delete saved view ${view.name}`}
            className="h-8 w-8 rounded-l-none text-muted-foreground hover:text-destructive"
          >
            <Trash2 />
          </Button>
        </div>
      ))}

      {isSavingView ? (
        <div className="inline-flex items-center gap-1.5">
          <Input
            value={newViewName}
            onChange={(e) => setNewViewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSaveSubmit()
              if (e.key === "Escape") setIsSavingView(false)
            }}
            placeholder="e.g. CICS BSIT PWD"
            className="h-8 w-44 text-sm"
            autoFocus
          />
          <Button type="button" size="icon" onClick={handleSaveSubmit} aria-label="Save view">
            <Check />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={() => setIsSavingView(false)}
            aria-label="Cancel saving view"
          >
            <X />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="default"
          onClick={() => setIsSavingView(true)}
          className="h-8 px-3 text-xs border border-dashed border-border text-muted-foreground hover:text-primary"
        >
          <Plus data-icon="inline-start" />
          Save View
        </Button>
      )}
    </div>
  )
}
