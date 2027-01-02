"use client";

import React, { useEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut, RotateCcw, Check, Loader2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";

export interface AdminImageCropModalProps {
  isOpen: boolean;
  file: File | null;
  /** Rasio width / height, misal 3/4 (portrait) atau 4/3 (landscape) */
  aspectRatio: number;
  /** Label rasio untuk ditampilkan ke user, misal "3:4 Portrait" atau "4:3 Landscape" */
  aspectLabel?: string;
  /** Lebar maksimal output dalam px (default: 1200 untuk portrait, 1600 untuk landscape) */
  maxOutputWidth?: number;
  /** Ukuran ekspor piksel pasti (misal { width: 2000, height: 500 }) */
  outputSize?: { width: number; height: number };
  /** Kualitas WebP 0..1 (default: 0.92 visually-lossless) */
  quality?: number;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val));
}

export function AdminImageCropModal({
  isOpen,
  file,
  aspectRatio,
  aspectLabel,
  maxOutputWidth,
  outputSize,
  quality = 0.92,
  onCancel,
  onConfirm,
}: AdminImageCropModalProps) {
  const [imageSrc, setImageSrc] = useState<string>("");
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(
    null
  );
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startOffsetX: number;
    startOffsetY: number;
  } | null>(null);
  const imgElementRef = useRef<HTMLImageElement | null>(null);

  // Crop viewport dimensions in CSS px
  const isPortrait = aspectRatio < 1;
  const boxW = aspectRatio >= 3 ? 440 : isPortrait ? 270 : 384;
  const boxH = Math.max(72, Math.round(boxW / aspectRatio));

  useEffect(() => {
    if (!isOpen || !file) {
      setImageSrc("");
      setNaturalSize(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setImageSrc(url);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize(null);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [isOpen, file]);

  const baseScale = naturalSize
    ? Math.max(boxW / naturalSize.w, boxH / naturalSize.h)
    : 1;

  const dispW = naturalSize ? naturalSize.w * baseScale * zoom : boxW;
  const dispH = naturalSize ? naturalSize.h * baseScale * zoom : boxH;

  const clampOffset = (x: number, y: number, targetZoom = zoom) => {
    if (!naturalSize) return { x: 0, y: 0 };
    const w = naturalSize.w * baseScale * targetZoom;
    const h = naturalSize.h * baseScale * targetZoom;
    const maxX = Math.max(0, (w - boxW) / 2);
    const maxY = Math.max(0, (h - boxH) / 2);
    return {
      x: clamp(x, -maxX, maxX),
      y: clamp(y, -maxY, maxY),
    };
  };

  const handleZoomChange = (nextZoom: number) => {
    const z = clamp(nextZoom, 1, 3);
    setZoom(z);
    setOffset((prev) => clampOffset(prev.x, prev.y, z));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!naturalSize) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startOffsetX: offset.x,
      startOffsetY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(
      clampOffset(
        dragStartRef.current.startOffsetX + dx,
        dragStartRef.current.startOffsetY + dy
      )
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    handleZoomChange(zoom + delta);
  };

  const handleConfirm = async () => {
    if (!file || !naturalSize || !imgElementRef.current) return;
    setIsExporting(true);

    try {
      const scaleToSource = 1 / (baseScale * zoom);
      const cropLeftDisp = (dispW - boxW) / 2 - offset.x;
      const cropTopDisp = (dispH - boxH) / 2 - offset.y;

      const sx = clamp(cropLeftDisp * scaleToSource, 0, naturalSize.w);
      const sy = clamp(cropTopDisp * scaleToSource, 0, naturalSize.h);
      const sw = clamp(boxW * scaleToSource, 1, naturalSize.w - sx);
      const sh = clamp(boxH * scaleToSource, 1, naturalSize.h - sy);

      const targetMaxW = outputSize?.width || maxOutputWidth || (isPortrait ? 1200 : 1600);
      const outW = outputSize ? outputSize.width : Math.min(Math.round(sw), targetMaxW);
      const outH = outputSize ? outputSize.height : Math.max(1, Math.round(outW / aspectRatio));

      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        onConfirm(file);
        return;
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(
        imgElementRef.current,
        sx,
        sy,
        sw,
        sh,
        0,
        0,
        outW,
        outH
      );

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob) {
              resolve(webpBlob);
            } else {
              canvas.toBlob((jpegBlob) => resolve(jpegBlob), "image/jpeg", quality);
            }
          },
          "image/webp",
          quality
        );
      });

      if (!blob) {
        onConfirm(file);
        return;
      }

      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const baseName = file.name.replace(/\.[^.]+$/, "");
      const croppedFile = new File([blob], `${baseName}_cropped.${ext}`, {
        type: blob.type,
        lastModified: Date.now(),
      });

      onConfirm(croppedFile);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title="Sesuaikan & Potong Gambar"
      subtitle={`Geser untuk mengatur posisi · Rasio ${
        aspectLabel || (isPortrait ? "3:4 Portrait" : "4:3 Landscape")
      } · Kompresi WebP kualitas tinggi`}
      maxWidth="max-w-lg"
      footer={
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary cursor-pointer"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>Reset</span>
          </button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isExporting}
              onClick={onCancel}
              className="h-9 px-4 rounded-[10px] text-xs font-semibold cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isExporting || !naturalSize}
              onClick={handleConfirm}
              className="h-9 px-4 rounded-[10px] bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-[#A3E85A] dark:text-zinc-950 text-xs font-bold cursor-pointer"
            >
              {isExporting ? (
                <>
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <Check size={14} aria-hidden="true" />
                  <span>Gunakan gambar</span>
                </>
              )}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-4 pb-2">
        {/* Interactive Crop Box */}
        <div
          style={{ width: boxW, height: boxH, maxWidth: "100%" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className="relative overflow-hidden rounded-2xl border-2 border-zinc-900 dark:border-[#A3E85A] bg-zinc-950 select-none touch-none cursor-grab active:cursor-grabbing"
        >
          {imageSrc && (
            <img
              ref={imgElementRef}
              src={imageSrc}
              alt="Crop preview"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNaturalSize({ w: el.naturalWidth, h: el.naturalHeight });
              }}
              style={{
                width: `${dispW}px`,
                height: `${dispH}px`,
                maxWidth: "none",
                transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
              }}
              className="absolute left-1/2 top-1/2 pointer-events-none select-none"
            />
          )}

          {/* Rule-of-thirds grid overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
          >
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="border border-white/20" />
            ))}
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="w-full max-w-sm flex items-center gap-3">
          <button
            type="button"
            aria-label="Perkecil"
            onClick={() => handleZoomChange(zoom - 0.15)}
            className="p-1.5 rounded-lg border border-border-default hover:bg-bg-well text-text-secondary hover:text-text-primary cursor-pointer"
          >
            <ZoomOut size={14} aria-hidden="true" />
          </button>

          <input
            type="range"
            min={1}
            max={3}
            step={0.02}
            value={zoom}
            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
            aria-label="Zoom gambar"
            className="flex-1 accent-zinc-900 dark:accent-[#A3E85A] cursor-pointer"
          />

          <button
            type="button"
            aria-label="Perbesar"
            onClick={() => handleZoomChange(zoom + 0.15)}
            className="p-1.5 rounded-lg border border-border-default hover:bg-bg-well text-text-secondary hover:text-text-primary cursor-pointer"
          >
            <ZoomIn size={14} aria-hidden="true" />
          </button>

          <span className="text-[11px] font-mono font-semibold text-text-secondary w-10 text-right tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
        </div>
      </div>
    </Modal>
  );
}
