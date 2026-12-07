import { TARGET_IMAGE_MAX_BYTES } from "./constants";

export interface CompressedImageResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Gagal membaca berkas gambar."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Mengompresi gambar di sisi klien memakai Canvas agar ukurannya <= 300 KB
 * sebelum diunggah ke Supabase Storage (PRD Bagian 8 & 6).
 */
export async function compressListingImage(
  inputFile: File,
  maxBytes: number = TARGET_IMAGE_MAX_BYTES
): Promise<CompressedImageResult> {
  if (!inputFile.type.startsWith("image/")) {
    throw new Error(`Berkas "${inputFile.name}" bukan gambar yang valid.`);
  }

  const img = await loadImageElement(inputFile);
  let targetMaxDim = 1400;
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  const scaleToMax = (w: number, h: number, maxDim: number) => {
    if (w <= maxDim && h <= maxDim) return { w, h };
    if (w >= h) {
      return { w: maxDim, h: Math.max(1, Math.round((h * maxDim) / w)) };
    }
    return { w: Math.max(1, Math.round((w * maxDim) / h)), h: maxDim };
  };

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Peramban tidak mendukung kompresi gambar Canvas.");
  }

  // Uji dukungan WebP; jika tidak didukung, pakai JPEG
  canvas.width = 2;
  canvas.height = 2;
  const webpTest = await canvasToBlob(canvas, "image/webp", 0.8);
  const mimeType = webpTest?.type === "image/webp" ? "image/webp" : "image/jpeg";
  const ext = mimeType === "image/webp" ? "webp" : "jpg";

  let bestBlob: Blob | null = null;
  let finalW = width;
  let finalH = height;

  for (let pass = 0; pass < 4; pass++) {
    const scaled = scaleToMax(width, height, targetMaxDim);
    finalW = scaled.w;
    finalH = scaled.h;
    canvas.width = finalW;
    canvas.height = finalH;

    // Isi latar putih untuk PNG transparan saat diekspor ke JPEG
    if (mimeType === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, finalW, finalH);
    } else {
      ctx.clearRect(0, 0, finalW, finalH);
    }
    ctx.drawImage(img, 0, 0, finalW, finalH);

    const qualities = [0.84, 0.74, 0.64, 0.54, 0.44, 0.35];
    for (const quality of qualities) {
      const blob = await canvasToBlob(canvas, mimeType, quality);
      if (!blob) continue;
      bestBlob = blob;
      if (blob.size <= maxBytes) {
        const baseName = inputFile.name.replace(/\.[^.]+$/, "");
        const file = new File([blob], `${baseName}.${ext}`, {
          type: mimeType,
          lastModified: Date.now(),
        });
        return {
          file,
          originalSize: inputFile.size,
          compressedSize: blob.size,
          width: finalW,
          height: finalH,
        };
      }
    }

    // Jika masih di atas 300 KB, kecilkan resolusi lalu ulangi
    targetMaxDim = Math.round(targetMaxDim * 0.75);
  }

  if (!bestBlob) {
    throw new Error("Gagal mengompresi gambar.");
  }

  const baseName = inputFile.name.replace(/\.[^.]+$/, "");
  const fallbackFile = new File([bestBlob], `${baseName}.${ext}`, {
    type: mimeType,
    lastModified: Date.now(),
  });

  return {
    file: fallbackFile,
    originalSize: inputFile.size,
    compressedSize: bestBlob.size,
    width: finalW,
    height: finalH,
  };
}
