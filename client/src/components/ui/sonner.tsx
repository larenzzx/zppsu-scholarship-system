import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      gap={10}
      offset={20}
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--card)",
          "--normal-text": "var(--card-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius-xl)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-card group-[.toaster]:text-card-foreground group-[.toaster]:border-border group-[.toaster]:shadow-[0_14px_32px_-12px_rgba(38,4,12,0.22)] group-[.toaster]:rounded-xl font-sans",
          title: "font-serif font-semibold text-sm tracking-[-0.01em] text-foreground",
          description: "group-[.toast]:!text-muted-foreground text-xs leading-relaxed",
          actionButton:
            "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:rounded-md group-[.toast]:text-xs group-[.toast]:font-medium",
          cancelButton:
            "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground group-[.toast]:rounded-md group-[.toast]:text-xs",
          error: "group-[.toaster]:!bg-card group-[.toaster]:!border-destructive/30 group-[.toaster]:!text-foreground group-[.toaster]:[&_svg]:!text-destructive",
          success: "group-[.toaster]:!bg-card group-[.toaster]:!border-primary/25 group-[.toaster]:!text-foreground group-[.toaster]:[&_svg]:!text-primary",
          warning: "group-[.toaster]:!bg-card group-[.toaster]:!border-accent/50 group-[.toaster]:!text-foreground group-[.toaster]:[&_svg]:!text-accent-foreground dark:group-[.toaster]:[&_svg]:!text-accent",
          info: "group-[.toaster]:!bg-card group-[.toaster]:!border-primary/20 group-[.toaster]:!text-foreground group-[.toaster]:[&_svg]:!text-primary",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
