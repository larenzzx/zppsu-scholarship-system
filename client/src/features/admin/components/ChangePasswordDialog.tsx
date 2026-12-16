import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { KeyRound } from "lucide-react"
import { apiClient } from "@/lib/axios"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { SidebarMenuButton } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const MIN_LENGTH = 8 // same rule as server/src/utils/passwordPolicy.ts

/** Sidebar item for the signed-in admin or staff member to change their own password. */
export default function ChangePasswordDialog({ onChanged }: { onChanged: () => void }) {
  const [open, setOpen] = useState(false)
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [saving, setSaving] = useState(false)

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (!next) {
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (newPassword.trim().length < MIN_LENGTH) return toast.error(`New password must be at least ${MIN_LENGTH} characters`)
    if (newPassword !== confirmPassword) return toast.error("The new passwords do not match")
    setSaving(true)
    try {
      await apiClient.post("/auth/change-password", { currentPassword, newPassword })
      toast.success("Password changed. Please sign in with your new password.")
      handleOpenChange(false)
      onChanged()
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to change password")
    } finally {
      setSaving(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger render={<SidebarMenuButton size="lg" tooltip="Change Password" />}>
        <KeyRound />
        <span className="text-sm group-data-[collapsible=icon]:hidden">Change Password</span>
      </AlertDialogTrigger>
      <AlertDialogContent className="sm:max-w-md p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-serif font-bold">Change Password</AlertDialogTitle>
            <AlertDialogDescription>
              Enter your current password and a new one (at least {MIN_LENGTH} characters). You will be signed out and must sign in again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="current-password">Current password</Label>
            <Input id="current-password" type="password" autoComplete="current-password" required
              value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <Input id="new-password" type="password" autoComplete="new-password" required minLength={MIN_LENGTH}
              value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <Input id="confirm-password" type="password" autoComplete="new-password" required
              value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>
          <AlertDialogFooter className="flex gap-3 sm:space-x-0 w-full pt-2">
            <Button type="button" variant="outline" className="flex-1 h-11" onClick={() => handleOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 h-11" disabled={saving}>
              {saving ? "Saving..." : "Change Password"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
