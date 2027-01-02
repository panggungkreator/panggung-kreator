import { compressImage } from '../file-compress'

export async function compressImageForTarget(
  file: File,
  target: 'avatar' | 'portfolio' | 'thumbnail' | 'proof' | 'receipt'
): Promise<File> {
  const configs = {
    avatar: { maxW: 500, maxH: 500, quality: 0.88 },
    portfolio: { maxW: 1440, maxH: 960, quality: 0.88 },
    thumbnail: { maxW: 500, maxH: 375, quality: 0.85 },
    proof: { maxW: 1280, maxH: 1600, quality: 0.85 },
    receipt: { maxW: 1280, maxH: 1600, quality: 0.85 },
  }

  const { maxW, maxH, quality } = configs[target]
  return await compressImage(file, maxW, maxH, quality)
}

export interface LosslessCompressResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  savedPercent: number;
}

/**
 * Kompresi gambar Lossless / Visually-Lossless:
 * - Menjaga resolusi tinggi (hingga 2560px) agar detail foto tajam & jernih
 * - Menggunakan canvas smoothing berkualitas tinggi
 * - Mengonversi ke WebP kualitas tinggi (0.92) untuk mempertahankan 100% detail visual
 *   dengan pengurangan ukuran file 40-70%
 * - Mempertahankan file asli jika hasil kompresi tidak lebih kecil
 */
export async function compressImageLossless(
  file: File,
  options?: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
  }
): Promise<LosslessCompressResult> {
  if (!file.type.startsWith("image/")) {
    return { file, originalSize: file.size, compressedSize: file.size, savedPercent: 0 };
  }

  // Jaga animasi GIF atau vektor SVG tanpa dikompres
  if (file.type === "image/gif" || file.type === "image/svg+xml") {
    return { file, originalSize: file.size, compressedSize: file.size, savedPercent: 0 };
  }

  const maxWidth = options?.maxWidth || 2560;
  const maxHeight = options?.maxHeight || 2560;
  const quality = options?.quality ?? 0.92;

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Skala proporsional jika melewati batas dimensi maksimal
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");

        if (!ctx) {
          resolve({ file, originalSize: file.size, compressedSize: file.size, savedPercent: 0 });
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        const outputType = "image/webp";

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve({ file, originalSize: file.size, compressedSize: file.size, savedPercent: 0 });
              return;
            }

            if (blob.size < file.size || width < img.width || height < img.height) {
              const newFileName = file.name.replace(/\.[^.]+$/, ".webp");
              const compressedFile = new File([blob], newFileName, {
                type: outputType,
                lastModified: Date.now(),
              });
              const saved = Math.max(0, Math.round((1 - blob.size / file.size) * 100));
              resolve({
                file: compressedFile,
                originalSize: file.size,
                compressedSize: blob.size,
                savedPercent: saved,
              });
            } else {
              resolve({
                file,
                originalSize: file.size,
                compressedSize: file.size,
                savedPercent: 0,
              });
            }
          },
          outputType,
          quality
        );
      };

      img.onerror = () => {
        resolve({ file, originalSize: file.size, compressedSize: file.size, savedPercent: 0 });
      };
    };

    reader.onerror = () => {
      resolve({ file, originalSize: file.size, compressedSize: file.size, savedPercent: 0 });
    };
  });
}

function loadFileToImage(file: File): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

export interface LogoVisualAnalysis {
  hasTransparency: boolean;
  isPredominantlyLight: boolean;
}

/**
 * Menganalisis transparansi dan tingkat kecerahan piksel logo
 * untuk menentukan apakah logo cocok dikonversi otomatis ke versi putih (dark mode)
 * atau hitam/latar gelap (light mode).
 */
export async function analyzeLogoVisual(file: File): Promise<LogoVisualAnalysis> {
  if (!file.type.startsWith("image/")) {
    return { hasTransparency: false, isPredominantlyLight: false };
  }

  const img = await loadFileToImage(file);
  if (!img || !img.width || !img.height) {
    return { hasTransparency: false, isPredominantlyLight: false };
  }

  const maxSample = 256;
  const scale = Math.min(1, maxSample / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { hasTransparency: false, isPredominantlyLight: false };

  ctx.drawImage(img, 0, 0, width, height);
  const { data } = ctx.getImageData(0, 0, width, height);

  let transparentPixels = 0;
  let visiblePixels = 0;
  let lightVisiblePixels = 0;
  let luminanceSum = 0;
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
    visiblePixels++;
    luminanceSum += luminance;
    if (luminance >= 200) {
      lightVisiblePixels++;
    }
  }

  if (visiblePixels === 0) {
    return { hasTransparency: false, isPredominantlyLight: false };
  }

  const transparentRatio = transparentPixels / totalPixels;
  const avgLuminance = luminanceSum / visiblePixels;
  const lightRatio = lightVisiblePixels / visiblePixels;

  return {
    hasTransparency: transparentRatio >= 0.05,
    isPredominantlyLight:
      transparentRatio >= 0.05 && avgLuminance >= 215 && lightRatio >= 0.8,
  };
}

/**
 * Mendeteksi apakah file gambar adalah logo berwarna putih/sangat terang
 * dengan latar belakang transparan (yang akan hilang pada latar terang).
 */
export async function isLightTransparentLogo(file: File): Promise<boolean> {
  const analysis = await analyzeLogoVisual(file);
  return analysis.isPredominantlyLight;
}

/**
 * Mengubah semua piksel terlihat pada logo transparan menjadi putih murni (#FFFFFF)
 * sambil menjaga alpha channel dan kehalusan tepi untuk tampilan dark mode.
 */
export async function convertLogoToWhite(
  file: File,
  options?: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
  }
): Promise<File> {
  const img = await loadFileToImage(file);
  if (!img || !img.width || !img.height) {
    throw new Error("Gagal membaca gambar untuk membuat versi putih dark mode.");
  }

  const maxWidth = options?.maxWidth || 1600;
  const maxHeight = options?.maxHeight || 1600;
  const quality = options?.quality ?? 0.92;

  let width = img.width;
  let height = img.height;
  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Canvas tidak tersedia di browser ini.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const { data } = imageData;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0) {
      data[i] = 255;
      data[i + 1] = 255;
      data[i + 2] = 255;
    }
  }
  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality)
  );
  if (!blob) {
    throw new Error("Gagal mengekspor logo versi putih.");
  }

  const baseName = file.name.replace(/\.[^.]+$/, "");
  return new File([blob], `${baseName}-white.webp`, {
    type: "image/webp",
    lastModified: Date.now(),
  });
}

/**
 * Membalik warna RGB gambar (mis. logo putih transparan -> hitam transparan)
 * sambil menjaga alpha channel dan ketajaman tepi, lalu ekspor sebagai WebP kualitas tinggi.
 */
export async function invertImageToDark(
  file: File,
  options?: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
  }
): Promise<File> {
  const img = await loadFileToImage(file);
  if (!img || !img.width || !img.height) {
    throw new Error("Gagal membaca gambar untuk invert warna.");
  }

  const maxWidth = options?.maxWidth || 1600;
  const maxHeight = options?.maxHeight || 1600;
  const quality = options?.quality ?? 0.92;

  let width = img.width;
  let height = img.height;
  if (width > maxWidth || height > maxHeight) {
    const ratio = Math.min(maxWidth / width, maxHeight / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("Canvas tidak tersedia di browser ini.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const { data } = imageData;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0) {
      data[i] = 255 - data[i];
      data[i + 1] = 255 - data[i + 1];
      data[i + 2] = 255 - data[i + 2];
    }
  }
  ctx.putImageData(imageData, 0, 0);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality)
  );
  if (!blob) {
    throw new Error("Gagal mengekspor hasil invert logo.");
  }

  const baseName = file.name.replace(/\.[^.]+$/, "");
  return new File([blob], `${baseName}-dark.webp`, {
    type: "image/webp",
    lastModified: Date.now(),
  });
}

/**
 * Menambahkan latar gelap solid (#1a1a1a) dengan sudut membulat & padding proporsional
 * di belakang logo transparan agar warna putih identitas brand tetap terjaga
 * dan terlihat jelas di latar terang maupun gelap.
 */
export async function addDarkBackgroundToLogo(
  file: File,
  options?: {
    backgroundColor?: string;
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
  }
): Promise<File> {
  const img = await loadFileToImage(file);
  if (!img || !img.width || !img.height) {
    throw new Error("Gagal membaca gambar untuk menambahkan latar gelap.");
  }

  const backgroundColor = options?.backgroundColor || "#1a1a1a";
  const maxWidth = options?.maxWidth || 1600;
  const maxHeight = options?.maxHeight || 1600;
  const quality = options?.quality ?? 0.92;

  let drawW = img.width;
  let drawH = img.height;

  let padX = Math.round(Math.max(drawW * 0.12, drawH * 0.25));
  let padY = Math.round(Math.max(drawH * 0.22, drawW * 0.06));
  let canvasW = drawW + padX * 2;
  let canvasH = drawH + padY * 2;

  if (canvasW > maxWidth || canvasH > maxHeight) {
    const ratio = Math.min(maxWidth / canvasW, maxHeight / canvasH);
    drawW = Math.max(1, Math.round(drawW * ratio));
    drawH = Math.max(1, Math.round(drawH * ratio));
    padX = Math.round(padX * ratio);
    padY = Math.round(padY * ratio);
    canvasW = drawW + padX * 2;
    canvasH = drawH + padY * 2;
  }

  const canvas = document.createElement("canvas");
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas tidak tersedia di browser ini.");
  }

  const radius = Math.round(Math.min(canvasW, canvasH) * 0.14);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Gambar latar #1a1a1a dengan sudut membulat
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.lineTo(canvasW - radius, 0);
  ctx.quadraticCurveTo(canvasW, 0, canvasW, radius);
  ctx.lineTo(canvasW, canvasH - radius);
  ctx.quadraticCurveTo(canvasW, canvasH, canvasW - radius, canvasH);
  ctx.lineTo(radius, canvasH);
  ctx.quadraticCurveTo(0, canvasH, 0, canvasH - radius);
  ctx.lineTo(0, radius);
  ctx.quadraticCurveTo(0, 0, radius, 0);
  ctx.closePath();
  ctx.fillStyle = backgroundColor;
  ctx.fill();

  ctx.drawImage(img, padX, padY, drawW, drawH);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality)
  );
  if (!blob) {
    throw new Error("Gagal mengekspor logo dengan latar gelap.");
  }

  const baseName = file.name.replace(/\.[^.]+$/, "");
  return new File([blob], `${baseName}-darkbg.webp`, {
    type: "image/webp",
    lastModified: Date.now(),
  });
}
