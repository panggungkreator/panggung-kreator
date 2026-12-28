"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

const DialogPortal = DialogPrimitive.Portal;

const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] modal-overlay-anim",
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, style, ...props }, ref) => {
  const innerRef = React.useRef<HTMLDivElement | null>(null);
  const closeBtnRef = React.useRef<HTMLButtonElement | null>(null);

  const dragStartY = React.useRef<number | null>(null);
  const dragStartTime = React.useRef<number>(0);
  const [dragOffsetY, setDragOffsetY] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);

  const setCombinedRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      innerRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref]
  );

  const isMobileViewport = () =>
    typeof window !== "undefined" && window.innerWidth < 640;

  const canStartSwipe = (target: EventTarget | null) => {
    if (!innerRef.current || !(target instanceof HTMLElement)) return false;

    if (target.closest("[data-sheet-handle='true']")) return true;

    let el: HTMLElement | null = target;
    while (el && el !== innerRef.current) {
      if (el.scrollHeight > el.clientHeight && el.scrollTop > 0) {
        return false;
      }
      el = el.parentElement;
    }

    return innerRef.current.scrollTop <= 0;
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    props.onTouchStart?.(e);
    if (!isMobileViewport() || e.touches.length !== 1) return;
    if (!canStartSwipe(e.target)) return;

    dragStartY.current = e.touches[0].clientY;
    dragStartTime.current = Date.now();
    setIsDragging(false);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    props.onTouchMove?.(e);
    if (dragStartY.current === null || !isMobileViewport()) return;

    const deltaY = e.touches[0].clientY - dragStartY.current;
    if (deltaY > 6) {
      setIsDragging(true);
      setDragOffsetY(deltaY);
    } else if (isDragging && deltaY <= 0) {
      setDragOffsetY(0);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    props.onTouchEnd?.(e);
    if (dragStartY.current === null) return;

    const elapsed = Math.max(1, Date.now() - dragStartTime.current);
    const velocity = dragOffsetY / elapsed;
    const shouldClose = dragOffsetY > 95 || (velocity > 0.45 && dragOffsetY > 32);

    dragStartY.current = null;
    setIsDragging(false);

    if (shouldClose) {
      closeBtnRef.current?.click();
      window.setTimeout(() => setDragOffsetY(0), 260);
    } else {
      setDragOffsetY(0);
    }
  };

  const mergedStyle: React.CSSProperties = {
    ...style,
    ...(dragOffsetY > 0
      ? {
          transform: `translate3d(0, ${dragOffsetY}px, 0)`,
          transition: isDragging
            ? "none"
            : "transform 280ms cubic-bezier(0.32, 0.72, 0, 1)",
        }
      : isDragging
      ? { transition: "none" }
      : {}),
  };

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={setCombinedRef}
        data-lenis-prevent
        onOpenAutoFocus={(e) => {
          props.onOpenAutoFocus?.(e);
          if (!e.defaultPrevented) {
            e.preventDefault();
          }
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={mergedStyle}
        className={cn(
          "modal-sheet-content fixed left-0 right-0 bottom-0 top-auto z-50 flex flex-col w-full max-w-none sm:max-w-lg sm:left-1/2 sm:top-1/2 sm:right-auto sm:bottom-auto sm:-translate-x-1/2 sm:-translate-y-1/2 gap-3 sm:gap-4 border-t sm:border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-5 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-8 shadow-2xl rounded-t-[24px] rounded-b-none sm:rounded-[24px] overflow-hidden max-h-[88dvh] sm:max-h-[90vh]",
          className
        )}
        {...props}
      >
        {/* Mobile Swipe Grab Handle */}
        <div
          data-sheet-handle="true"
          className="sm:hidden flex items-center justify-center pt-1 pb-2 -mt-1 shrink-0 touch-none cursor-grab active:cursor-grabbing"
          aria-hidden="true"
        >
          <span className="w-10 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        {children}

        <DialogPrimitive.Close
          ref={closeBtnRef}
          className="absolute right-5 top-5 sm:right-6 sm:top-6 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground cursor-pointer"
        >
          <X className="h-4.5 w-4.5 text-zinc-400 hover:text-zinc-650 dark:hover:text-white" />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 text-left pb-4 border-b border-zinc-100 dark:border-zinc-800/60 mb-2 shrink-0",
      className
    )}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-6 border-t border-zinc-100 dark:border-zinc-800/60 mt-2 shrink-0 bg-white dark:bg-zinc-950",
      className
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-sm font-black text-zinc-900 dark:text-white uppercase tracking-widest font-title",
      className
    )}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-xs text-zinc-500 dark:text-zinc-400", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
