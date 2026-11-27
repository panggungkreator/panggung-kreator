"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

function subscribeMobile(callback: () => void) {
  const mql = window.matchMedia("(max-width: 639px)")
  mql.addEventListener("change", callback)
  return () => mql.removeEventListener("change", callback)
}

function getMobileSnapshot() {
  return window.matchMedia("(max-width: 639px)").matches
}

function getServerMobileSnapshot() {
  return false
}

const Toaster = ({ position, ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()
  const isMobile = React.useSyncExternalStore(
    subscribeMobile,
    getMobileSnapshot,
    getServerMobileSnapshot
  )

  const resolvedPosition = position ?? (isMobile ? "bottom-center" : "top-center")

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group !z-[99999]"
      position={resolvedPosition}
      mobileOffset={{ bottom: 24, left: 16, right: 16 }}
      icons={{
        success: (
          <CircleCheckIcon className="size-4 shrink-0" />
        ),
        info: (
          <InfoIcon className="size-4 shrink-0" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4 shrink-0" />
        ),
        error: (
          <OctagonXIcon className="size-4 shrink-0" />
        ),
        loading: (
          <Loader2Icon className="size-4 shrink-0 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "group toast !bg-zinc-950 !text-white !border-zinc-800 dark:!bg-white dark:!text-zinc-950 dark:!border-zinc-200 !shadow-2xl rounded-2xl font-sans font-bold text-xs border px-4 py-3.5 flex items-center gap-3",
          success:
            "!bg-zinc-950 !text-emerald-400 !border-emerald-500/40 dark:!bg-white dark:!text-emerald-700 dark:!border-emerald-300",
          error:
            "!bg-zinc-950 !text-rose-400 !border-rose-500/40 dark:!bg-white dark:!text-rose-700 dark:!border-rose-300",
          info:
            "!bg-zinc-950 !text-sky-400 !border-sky-500/40 dark:!bg-white dark:!text-sky-700 dark:!border-sky-300",
          warning:
            "!bg-zinc-950 !text-amber-300 !border-amber-500/40 dark:!bg-white dark:!text-amber-700 dark:!border-amber-300",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
