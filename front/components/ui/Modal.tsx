"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
  className?: string;
  contentClassName?: string;
}

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  headerRight,
  children,
  footer,
  maxWidth = "max-w-lg",
  className,
  contentClassName,
}: ModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className={cn(
          "w-full bg-white dark:bg-zinc-950 border-t sm:border border-zinc-200 dark:border-zinc-800 shadow-xl px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6 text-zinc-900 dark:text-zinc-100 overflow-hidden max-h-[88dvh] sm:max-h-[90vh] rounded-t-[24px] rounded-b-none sm:rounded-3xl gap-0",
          maxWidth,
          className
        )}
      >
        {(title || icon || subtitle || headerRight) && (
          <DialogHeader className="flex flex-row items-center justify-between gap-3 mb-0 pb-3.5 pr-7 border-b border-zinc-150 dark:border-zinc-800/80 shrink-0 space-y-0 text-left">
            <div className="flex items-center gap-3 min-w-0">
              {icon && (
                <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 flex items-center justify-center font-bold text-base shrink-0 border border-zinc-200/60 dark:border-zinc-700/60 overflow-hidden">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                {title && (
                  <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-100 font-title tracking-tight normal-case truncate">
                    {title}
                  </DialogTitle>
                )}
                {subtitle && (
                  <DialogDescription className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 font-medium truncate">
                    {subtitle}
                  </DialogDescription>
                )}
              </div>
            </div>
            {headerRight && <div className="shrink-0">{headerRight}</div>}
          </DialogHeader>
        )}

        {children && (
          <div
            data-lenis-prevent
            className={cn("flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar pt-4 space-y-3", contentClassName)}
          >
            {children}
          </div>
        )}

        {footer && <div className="pt-3 mt-3 shrink-0 border-t border-zinc-150 dark:border-zinc-800/80">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}

export function ModalSection({
  title,
  titleColor = "text-zinc-500 dark:text-zinc-400",
  children,
  className,
}: {
  title?: string;
  titleColor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-zinc-50/80 dark:bg-zinc-900/40 p-4 rounded-lg border border-zinc-200/80 dark:border-zinc-800/80",
        className
      )}
    >
      {title && (
        <h4
          className={cn(
            "font-semibold mb-2.5 uppercase tracking-wider text-[10px]",
            titleColor
          )}
        >
          {title}
        </h4>
      )}
      {children}
    </div>
  );
}
