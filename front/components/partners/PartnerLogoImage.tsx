"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "./PartnerLogoImage.module.css";

interface PartnerLogoImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  className: string;
  darkWhiteClassName?: string;
  darkWhiteMode?: boolean | null;
  loading?: "eager" | "lazy";
  onError?: () => void;
}

function detectLogoClass(img: HTMLImageElement) {
  if (!img.naturalWidth || !img.naturalHeight) return;
  const maxSample = 48;
  const scale = Math.min(1, maxSample / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  ctx.drawImage(img, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);

  let transparentPixels = 0;
  let visiblePixels = 0;
  let whitePixels = 0;
  let contrastingPixels = 0;
  let darkEdgePixels = 0;
  let lightEdgePixels = 0;
  const totalPixels = width * height;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a <= 25) {
      transparentPixels++;
      continue;
    }
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (a > 220 && Math.min(r, g, b) > 230) whitePixels++;
    if (a > 220 && luminance < 190) contrastingPixels++;
    const pixel = i / 4;
    const column = pixel % width;
    const edge = pixel < width || pixel >= totalPixels - width || column === 0 || column === width - 1;
    if (edge && luminance < 55) darkEdgePixels++;
    if (edge && luminance > 220) lightEdgePixels++;
    visiblePixels++;
  }

  if (visiblePixels === 0) return;

  const transparentRatio = transparentPixels / totalPixels;

  if (transparentRatio >= 0.15) {
    if (whitePixels > 0 && contrastingPixels > whitePixels) {
      if (whitePixels >= visiblePixels * 0.15) {
        return styles.detailed;
      }
      return styles.lightBackground;
    }
    return styles.white;
  }
  const edgePixels = totalPixels - Math.max(0, width - 2) * Math.max(0, height - 2);
  if (lightEdgePixels >= edgePixels * 0.6) return styles.lightBackground;
  if (darkEdgePixels >= edgePixels * 0.85) return styles.darkBackground;
  if (darkEdgePixels >= edgePixels * 0.6) return styles.darkBadge;
}

export function PartnerLogoImage({
  src, alt, width, height, className, loading = "lazy", onError,
  darkWhiteClassName = styles.white, darkWhiteMode = null,
}: PartnerLogoImageProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [autoClass, setAutoClass] = useState<string>();
  const darkClass = darkWhiteMode === null ? autoClass : darkWhiteMode && darkWhiteClassName;
  const [disableCors, setDisableCors] = useState(false);

  const evaluateImage = (img: HTMLImageElement) => {
    if (darkWhiteMode !== null) return;
    try {
      setAutoClass(detectLogoClass(img));
    } catch {
      setAutoClass(undefined);
    }
  };

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      evaluateImage(img);
    }
  }, [src, darkWhiteMode]);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    evaluateImage(e.currentTarget);
  };

  const handleError = () => {
    if (!disableCors) {
      setDisableCors(true);
      return;
    }
    onError?.();
  };

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      crossOrigin={disableCors ? undefined : "anonymous"}
      onLoad={handleLoad}
      onError={handleError}
      className={darkClass ? `${className} ${darkClass}` : className}
    />
  );
}
