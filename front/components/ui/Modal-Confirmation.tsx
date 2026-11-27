"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Trash2, Clock } from "lucide-react";

const emptySubscribe = () => () => {};

export interface ModalConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description: React.ReactNode;
  onConfirm: () => void;
  isLoading?: boolean;
  type?: "delete" | "verify" | "default";
  confirmText?: string;
  cancelText?: string;
}

export const ModalConfirmation: React.FC<ModalConfirmationProps> = ({
  isOpen,
  onClose,
  title,
  description,
  onConfirm,
  isLoading = false,
  type = "default",
  confirmText,
  cancelText = "Batal",
}) => {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [isRendered, setIsRendered] = useState(isOpen);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setIsRendered(true);
    }
  }

  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragStartY = useRef<number | null>(null);
  const dragStartTime = useRef<number>(0);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    if (!isOpen && isRendered) {
      const timer = window.setTimeout(() => {
        setIsRendered(false);
        setDragOffsetY(0);
      }, 240);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, isRendered]);

  useEffect(() => {
    if (isRendered) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isRendered]);

  if (!isRendered || !mounted) return null;

  const isMobileViewport = () =>
    typeof window !== "undefined" && window.innerWidth < 640;

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (isLoading || !isMobileViewport() || e.touches.length !== 1) return;
    if (panelRef.current && panelRef.current.scrollTop > 0) return;

    dragStartY.current = e.touches[0].clientY;
    dragStartTime.current = Date.now();
    setIsDragging(false);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (dragStartY.current === null || isLoading || !isMobileViewport()) return;

    const deltaY = e.touches[0].clientY - dragStartY.current;
    if (deltaY > 6) {
      setIsDragging(true);
      setDragOffsetY(deltaY);
    } else if (isDragging && deltaY <= 0) {
      setDragOffsetY(0);
    }
  };

  const handleTouchEnd = () => {
    if (dragStartY.current === null) return;

    const elapsed = Math.max(1, Date.now() - dragStartTime.current);
    const velocity = dragOffsetY / elapsed;
    const shouldClose =
      !isLoading && (dragOffsetY > 95 || (velocity > 0.45 && dragOffsetY > 32));

    dragStartY.current = null;
    setIsDragging(false);

    if (shouldClose) {
      onClose();
    } else {
      setDragOffsetY(0);
    }
  };

  // Determine Icon and styles based on type
  let iconContainerClass = "bg-zinc-100 text-zinc-650 dark:bg-zinc-800 dark:text-zinc-400";
  let IconComponent = Clock;
  let confirmBtnClass = "bg-zinc-900 hover:bg-zinc-850 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900";
  let defaultConfirmText = "Konfirmasi";

  if (type === "delete") {
    iconContainerClass = "bg-[#fee2e2] text-[#b91c1c]";
    IconComponent = Trash2;
    confirmBtnClass = "bg-[#b91c1c] hover:bg-[#991b1b] text-white";
    defaultConfirmText = "Hapus";
  } else if (type === "verify") {
    iconContainerClass = "bg-[#fef9c3] text-[#713f12]";
    IconComponent = Clock;
    confirmBtnClass = "bg-[#15803d] hover:bg-[#166534] text-white";
    defaultConfirmText = "Konfirmasi";
  }

  const stateAttr = isOpen ? "open" : "closed";
  const dragStyle: React.CSSProperties | undefined =
    dragOffsetY > 0
      ? {
          transform: `translate3d(0, ${dragOffsetY}px, 0)`,
          transition: isDragging
            ? "none"
            : "transform 280ms cubic-bezier(0.32, 0.72, 0, 1)",
        }
      : isDragging
      ? { transition: "none" }
      : undefined;

  return createPortal(
    <div className="fixed inset-0 z-[9999]">
      <div
        data-state={stateAttr}
        className="fixed inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-xs modal-overlay-anim"
        onClick={() => !isLoading && onClose()}
      />
      <div
        ref={panelRef}
        data-state={stateAttr}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={dragStyle}
        className="modal-sheet-content fixed left-0 right-0 bottom-0 top-auto sm:left-1/2 sm:top-1/2 sm:right-auto sm:bottom-auto sm:-translate-x-1/2 sm:-translate-y-1/2 bg-white dark:bg-zinc-900 rounded-t-[24px] rounded-b-none sm:rounded-[2rem] border-t sm:border border-zinc-200 dark:border-white/10 shadow-2xl w-full sm:max-w-md overflow-y-auto max-h-[88dvh] sm:max-h-[90vh] px-6 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:p-8 text-center z-10"
      >
        {/* Mobile Swipe Grab Handle */}
        <div
          data-sheet-handle="true"
          className="sm:hidden flex items-center justify-center pt-1 pb-4 -mt-1 touch-none cursor-grab active:cursor-grabbing"
          aria-hidden="true"
        >
          <span className="w-10 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 ${iconContainerClass}`}>
          <IconComponent className="w-8 h-8" />
        </div>

        <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mb-2 font-title">
          {title}
        </h3>
        <div className="text-sm text-zinc-500 dark:text-zinc-400 mb-8 px-4 leading-relaxed">
          {description}
        </div>

        <div className="flex gap-3 justify-center">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-6 py-3 text-sm font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-full transition-all w-full cursor-pointer"
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-6 py-3 text-sm font-bold rounded-full transition-all flex justify-center items-center gap-2 w-full cursor-pointer ${confirmBtnClass}`}
          >
            {isLoading ? "Memproses..." : (confirmText || defaultConfirmText)}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
