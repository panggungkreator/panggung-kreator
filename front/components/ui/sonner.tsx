"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group !z-[99999]"
      position="top-center"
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
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "group toast !bg-white dark:!bg-zinc-900 !text-zinc-900 dark:!text-zinc-50 !border-zinc-200 dark:!border-zinc-700 !shadow-2xl rounded-2xl font-sans font-bold text-xs border px-4 py-3.5 flex items-center gap-3",
          success: "!bg-emerald-50 !text-emerald-900 !border-emerald-300 dark:!bg-[#0b291d] dark:!text-emerald-300 dark:!border-emerald-700/80",
          error: "!bg-red-50 !text-red-900 !border-red-300 dark:!bg-[#2c0e12] dark:!text-red-300 dark:!border-red-700/80",
          info: "!bg-sky-50 !text-sky-900 !border-sky-300 dark:!bg-[#0b2236] dark:!text-sky-300 dark:!border-sky-700/80",
          warning: "!bg-amber-50 !text-amber-900 !border-amber-300 dark:!bg-[#2b1f09] dark:!text-amber-300 dark:!border-amber-700/80",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
