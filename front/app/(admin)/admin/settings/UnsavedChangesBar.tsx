"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Save, RotateCcw, Loader2 } from "lucide-react";

interface UnsavedChangesBarProps {
  hasChanges: boolean;
  isSaving: boolean;
  onSave: () => void;
  onDiscard: () => void;
}

export default function UnsavedChangesBar({
  hasChanges,
  isSaving,
  onSave,
  onDiscard,
}: UnsavedChangesBarProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!hasChanges || !mounted) return null;

  return createPortal(
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-2xl pointer-events-none">
      <div className="pointer-events-auto bg-zinc-900/95 dark:bg-zinc-950/95 backdrop-blur-md text-white border border-zinc-700/80 dark:border-zinc-800 rounded-full sm:rounded-full px-4 py-3 sm:px-5 sm:py-3 shadow-[0_16px_48px_rgba(0,0,0,0.35)] flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 rounded-full bg-amber-500/20 text-amber-400 shrink-0">
            <AlertCircle size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold leading-tight">Perubahan Belum Disimpan</p>
            <p className="text-[11px] text-zinc-400 truncate">
              Anda memiliki perubahan form yang belum disimpan di tab ini.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
          <button
            type="button"
            onClick={onDiscard}
            disabled={isSaving}
            className="px-3.5 py-2 rounded-full text-xs font-bold text-zinc-300 hover:text-white hover:bg-zinc-800 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw size={13} />
            <span>Buang</span>
          </button>

          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="px-4 py-2 rounded-full bg-white text-zinc-900 hover:bg-zinc-100 font-bold text-xs flex items-center gap-1.5 transition-all shadow-md cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Save size={13} />
            )}
            <span>{isSaving ? "Menyimpan..." : "Simpan Perubahan"}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
