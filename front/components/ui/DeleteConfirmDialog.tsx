"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/Button";

interface DeleteConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string | React.ReactNode;
  onConfirm: () => void | Promise<void>;
  confirmLabel?: string;
  loadingLabel?: string;
  isLoading?: boolean;
  confirmClassName?: string;
}

export function DeleteConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  description,
  onConfirm,
  confirmLabel = "Hapus",
  loadingLabel = "Sedang menghapus...",
  isLoading = false,
  confirmClassName = "px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white bg-red-600 hover:bg-red-700 rounded-full cursor-pointer h-auto border-0 shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
}: DeleteConfirmDialogProps) {
  const [internalLoading, setInternalLoading] = useState(false);
  const busy = isLoading || internalLoading;

  const handleConfirm = async () => {
    if (busy) return;
    setInternalLoading(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } finally {
      setInternalLoading(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!busy) onOpenChange(open);
      }}
    >
      <DialogContent className="sm:max-w-md bg-white dark:bg-zinc-950 border-t sm:border border-zinc-200 dark:border-zinc-800 px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6 rounded-t-[24px] rounded-b-none sm:rounded-[24px]">
        <DialogHeader className="pb-2 mb-0 border-b-0">
          <DialogTitle className="text-base font-black text-zinc-900 dark:text-white uppercase tracking-wider">
            {title}
          </DialogTitle>
        </DialogHeader>
        
        <div className="text-sm text-zinc-650 dark:text-zinc-400 font-medium leading-relaxed px-1">
          {description}
        </div>

        <div className="flex flex-row justify-end gap-3 pt-4 px-1">
          <Button
            type="button"
            disabled={busy}
            onClick={() => onOpenChange(false)}
            className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 rounded-full cursor-pointer h-auto shadow-none disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className={confirmClassName}
          >
            {busy ? (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                {loadingLabel}
              </span>
            ) : (
              confirmLabel
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
