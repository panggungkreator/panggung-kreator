"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Upload, X, Loader2, ImageIcon, Crop } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { compressImageLossless } from "@/lib/utils/image-compress";
import { deleteStorageFile } from "@/lib/supabase/storage-cleanup";
import { AdminImageCropModal } from "@/components/admin/AdminImageCropModal";
import { cn } from "@/lib/utils";

export const STANDARD_IMAGE_MAX_SIZE_MB = 5;

export interface AdminImageUploadProps {
  value: string;
  onChange: (url: string) => void;
  /** Target preset penamaan file */
  target?: "avatar" | "portfolio" | "thumbnail";
  /** Bucket Supabase Storage (default: "media") */
  bucket?: string;
  /** Subfolder di dalam bucket */
  folder?: string;
  /** Batas ukuran file input sebelum kompresi dalam MB (default: 5MB) */
  maxSizeMB?: number;
  /** Layout uploader: compact (horizontal), avatar (kolom kiri), atau banner (poster) */
  variant?: "compact" | "avatar" | "banner";
  /** Rasio crop wajib (width / height), misal 3/4 (portrait) atau 4/3 (landscape) */
  cropAspect?: number;
  /** Label rasio crop untuk modal & helper, misal "3:4 Portrait" atau "4:3 Landscape" */
  cropAspectLabel?: string;
  label?: string;
  helperText?: string;
  className?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AdminImageUpload({
  value,
  onChange,
  target = "avatar",
  bucket = "media",
  folder = "uploads",
  maxSizeMB = STANDARD_IMAGE_MAX_SIZE_MB,
  variant = "compact",
  cropAspect,
  cropAspectLabel,
  label,
  helperText,
  className,
}: AdminImageUploadProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [pendingCropFile, setPendingCropFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [compressedInfo, setCompressedInfo] = useState<string>("");

  useEffect(() => {
    if (!value) {
      setCompressedInfo("");
    }
  }, [value]);

  const uploadFinalFile = async (finalFile: File, alreadyCompressed: boolean) => {
    setIsUploading(true);
    setError("");
    try {
      let fileToUpload = finalFile;

      if (!alreadyCompressed) {
        const res = await compressImageLossless(finalFile, {
          maxWidth: target === "avatar" ? 1200 : 1920,
          maxHeight: target === "avatar" ? 1600 : 1440,
          quality: 0.92,
        });
        fileToUpload = res.file;
      }

      const supabase = createClient();
      const ext = fileToUpload.name.split(".").pop() || "webp";
      const safeFolder = folder.replace(/^\/+|\/+$/g, "");
      const filePath = `${safeFolder}/${target}_${Date.now()}_${Math.random()
        .toString(36)
        .slice(2, 7)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, fileToUpload, {
          cacheControl: "3600",
          upsert: false,
          contentType: fileToUpload.type || "image/webp",
        });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from(bucket).getPublicUrl(filePath);

      const oldUrl = value;
      onChange(publicUrl);
      setCompressedInfo(formatFileSize(fileToUpload.size));

      if (
        oldUrl &&
        oldUrl !== publicUrl &&
        oldUrl.includes(`/storage/v1/object/public/${bucket}/`)
      ) {
        deleteStorageFile(supabase, oldUrl).catch(() => {});
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengunggah gambar.";
      setError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const processIncomingFile = (file: File | undefined) => {
    if (!file) return;
    setError("");

    if (!file.type.startsWith("image/")) {
      setError("File harus berupa gambar (JPG, PNG, atau WebP).");
      return;
    }

    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(
        `Ukuran maksimal ${maxSizeMB}MB (file Anda ${formatFileSize(file.size)}).`
      );
      return;
    }

    if (cropAspect && cropAspect > 0) {
      setPendingCropFile(file);
    } else {
      void uploadFinalFile(file, false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    processIncomingFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    if (isUploading) return;
    const file = e.dataTransfer.files?.[0];
    processIncomingFile(file);
  };

  const handleRemove = () => {
    const oldUrl = value;
    setError("");
    setCompressedInfo("");
    onChange("");

    if (oldUrl && oldUrl.includes(`/storage/v1/object/public/${bucket}/`)) {
      const supabase = createClient();
      deleteStorageFile(supabase, oldUrl).catch(() => {});
    }
  };

  const cropModal = cropAspect ? (
    <AdminImageCropModal
      isOpen={Boolean(pendingCropFile)}
      file={pendingCropFile}
      aspectRatio={cropAspect}
      aspectLabel={cropAspectLabel}
      maxOutputWidth={cropAspect < 1 ? 1200 : 1600}
      quality={0.92}
      onCancel={() => setPendingCropFile(null)}
      onConfirm={(croppedFile) => {
        setPendingCropFile(null);
        void uploadFinalFile(croppedFile, true);
      }}
    />
  ) : null;

  if (variant === "avatar") {
    const isPortrait = cropAspect ? cropAspect < 1 : false;
    return (
      <div
        className={cn(
          "flex flex-col items-center gap-2 shrink-0",
          isPortrait ? "w-32 sm:w-36" : "w-28",
          className
        )}
      >
        {cropModal}
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="sr-only"
        />

        <div
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className="relative group w-full"
        >
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            title={
              value
                ? "Klik atau drag gambar untuk mengganti foto"
                : "Klik atau drag gambar ke sini"
            }
            className={cn(
              "relative w-full rounded-2xl border-2 border-dashed overflow-hidden flex flex-col items-center justify-center gap-1.5 text-text-muted transition-colors cursor-pointer disabled:opacity-50",
              isPortrait ? "aspect-[3/4]" : "aspect-square",
              isDragOver
                ? "border-zinc-900 bg-zinc-100 dark:border-[#A3E85A] dark:bg-zinc-800/80 text-text-primary"
                : value
                  ? "border-solid border-zinc-300 dark:border-zinc-700 bg-bg-well hover:border-zinc-900 dark:hover:border-zinc-400"
                  : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950/50 hover:border-zinc-900 dark:hover:border-zinc-400"
            )}
          >
            {value ? (
              <img
                src={value}
                alt="Foto pembicara"
                width={144}
                height={192}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="px-2 text-center flex flex-col items-center gap-1">
                <Upload size={18} aria-hidden="true" />
                <span className="text-[11px] font-semibold text-text-primary leading-tight">
                  {isDragOver ? "Lepaskan foto" : "Unggah / Drop"}
                </span>
                <span className="text-[10px] text-text-muted">
                  {cropAspectLabel || (isPortrait ? "3:4 Portrait" : "Foto")}
                </span>
              </div>
            )}

            {value && !isUploading && (
              <span className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-[11px] font-semibold text-white">
                <Crop size={14} aria-hidden="true" />
                <span>{isDragOver ? "Lepaskan" : "Ganti & Crop"}</span>
              </span>
            )}

            {isUploading && (
              <span className="absolute inset-0 bg-black/55 flex items-center justify-center">
                <Loader2 size={18} className="text-white animate-spin" />
              </span>
            )}
          </button>

          {value && !isUploading && (
            <button
              type="button"
              aria-label="Hapus foto"
              title="Hapus foto"
              onClick={handleRemove}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-zinc-900 text-white hover:bg-red-600 flex items-center justify-center border-2 border-white dark:border-zinc-900 transition-colors cursor-pointer"
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>

        <span className="text-[10px] text-text-muted text-center leading-tight tabular-nums">
          {compressedInfo
            ? `${compressedInfo} · WebP`
            : `Maks. ${maxSizeMB}MB · WebP`}
        </span>

        {error && (
          <p className="text-[10px] font-medium text-red-600 dark:text-red-400 text-center leading-tight">
            {error}
          </p>
        )}
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className={cn("space-y-1.5", className)}>
        {cropModal}
        {label && (
          <span className="block text-[11px] font-semibold text-text-secondary">
            {label}
          </span>
        )}
        <div
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "flex items-center gap-3 p-2 rounded-xl border transition-colors",
            isDragOver
              ? "border-zinc-900 bg-zinc-100/80 dark:border-[#A3E85A] dark:bg-zinc-800/60"
              : "border-transparent"
          )}
        >
          <div className="relative w-12 h-12 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-bg-well overflow-hidden flex items-center justify-center shrink-0">
            {value ? (
              <img
                src={value}
                alt="Preview foto"
                width={48}
                height={48}
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageIcon
                size={18}
                className="text-text-muted"
                aria-hidden="true"
              />
            )}
            {isUploading && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <Loader2 size={16} className="text-white animate-spin" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                ref={fileInputRef}
                id={inputId}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-bg-card hover:bg-bg-well text-[11px] font-semibold text-text-primary inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload size={12} aria-hidden="true" />
                <span>{value ? "Ganti Foto" : "Unggah / Drop"}</span>
              </button>

              {value && (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={handleRemove}
                  className="h-8 px-2.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-500/10 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <X size={12} aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
            <p className="text-[10px] text-text-muted">
              {compressedInfo
                ? `Terkompresi (${compressedInfo} · WebP) · Maks. ${maxSizeMB}MB`
                : helperText ||
                  `Opsional · Drag & drop · Maks. ${maxSizeMB}MB (otomatis kompres WebP)`}
            </p>
          </div>
        </div>
        {error && (
          <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    );
  }

  // Banner variant (supports 4:3 / 3:4 landscape or 16:9)
  const bannerAspectClass =
    cropAspect && Math.abs(cropAspect - 4 / 3) < 0.05
      ? "aspect-[4/3] max-h-72"
      : "aspect-video max-h-56";

  return (
    <div className={cn("space-y-2", className)}>
      {cropModal}
      {label && (
        <span className="block text-[11px] font-semibold text-text-secondary">
          {label}
        </span>
      )}

      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
      />

      {value ? (
        <div
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "relative rounded-2xl border overflow-hidden bg-bg-well mx-auto w-full transition-colors",
            bannerAspectClass,
            isDragOver
              ? "border-2 border-zinc-900 dark:border-[#A3E85A]"
              : "border-zinc-300 dark:border-zinc-700"
          )}
        >
          <img
            src={value}
            alt="Preview poster"
            width={1600}
            height={1200}
            className="w-full h-full object-cover"
          />
          {isUploading && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <Loader2 size={22} className="text-white animate-spin" />
            </div>
          )}
          {isDragOver && !isUploading && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-xs font-bold">
              Lepaskan gambar untuk mengganti poster
            </div>
          )}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-3 rounded-lg bg-zinc-900/85 hover:bg-zinc-900 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Crop size={12} aria-hidden="true" />
              <span>Ganti & Crop</span>
            </button>
            <button
              type="button"
              aria-label="Hapus poster"
              disabled={isUploading}
              onClick={handleRemove}
              className="h-8 w-8 rounded-lg bg-zinc-900/85 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
          {compressedInfo && (
            <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-md bg-zinc-900/80 text-white text-[10px] font-medium tabular-nums">
              WebP HD · {compressedInfo}
            </span>
          )}
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "w-full py-8 px-4 rounded-2xl border-2 border-dashed transition-colors flex flex-col items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50",
              isDragOver
                ? "border-zinc-900 bg-zinc-100 dark:border-[#A3E85A] dark:bg-zinc-800/80"
                : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950/40 hover:bg-bg-well/60 hover:border-zinc-500"
            )}
          >
            {isUploading ? (
              <Loader2 size={22} className="text-text-secondary animate-spin" />
            ) : (
              <Upload
                size={20}
                className="text-text-secondary"
                aria-hidden="true"
              />
            )}
            <span className="text-xs font-semibold text-text-primary">
              {isUploading
                ? "Mengompresi & mengunggah..."
                : isDragOver
                  ? "Lepaskan gambar di sini"
                  : "Seret & lepas (drag & drop) poster ke sini, atau klik untuk pilih"}
            </span>
            <span className="text-[11px] text-text-muted">
              {helperText ||
                `${
                  cropAspectLabel ? `Crop ${cropAspectLabel} · ` : ""
                }JPG, PNG, WebP · Maks. ${maxSizeMB}MB · Kompresi WebP kualitas tinggi`}
            </span>
          </button>
        </div>
      )}

      {error && (
        <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
