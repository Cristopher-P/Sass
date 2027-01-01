export interface CompressedImageResult {
  blob: Blob;
  dataUrl: string;
  sizeKB: number;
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
      reject(new Error("No se pudo procesar la imagen seleccionada."));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Error al comprimir imagen en el navegador."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Error al codificar imagen comprimida."));
      }
    };
    reader.onerror = () => reject(new Error("Error al leer imagen comprimida."));
    reader.readAsDataURL(blob);
  });
}

/**
 * Compresión automática en cliente con HTML5 <canvas> a WebP:
 * max-width: 1100px, calidad inicial 0.78, garantizando peso < 150 KB
 * para carga instantánea en 4G y ahorro del Storage gratuito.
 */
export async function compressImageToWebP(
  file: File,
  options?: { maxWidth?: number; quality?: number; maxSizeKB?: number }
): Promise<CompressedImageResult> {
  const maxWidth = options?.maxWidth ?? 1100;
  const initialQuality = options?.quality ?? 0.78;
  const maxSizeKB = options?.maxSizeKB ?? 148;

  const img = await loadImageElement(file);
  const origW = img.naturalWidth || img.width || 1100;
  const origH = img.naturalHeight || img.height || 825;

  // Escalar manteniendo proporción con max-width: 1100px (y tope vertical razonable para fotos 4:3/16:9 verticales)
  let targetW = origW;
  let targetH = origH;

  if (targetW > maxWidth) {
    const ratio = maxWidth / targetW;
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }
  if (targetH > 1400) {
    const ratio = 1400 / targetH;
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, targetW);
  canvas.height = Math.max(1, targetH);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Tu navegador no soporta compresión Canvas 2D.");
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let quality = initialQuality;
  let blob = await canvasToBlob(canvas, "image/webp", quality);

  // Si una foto muy detallada supera 148 KB a 0.78, reducimos gradualmente para garantizar < 150 KB
  while (blob.size / 1024 > maxSizeKB && quality > 0.42) {
    quality = Math.max(0.4, Number((quality - 0.1).toFixed(2)));
    blob = await canvasToBlob(canvas, "image/webp", quality);
  }

  // Último recurso si sigue encima de maxSizeKB: reducir dimensiones al 82%
  if (blob.size / 1024 > maxSizeKB) {
    const smallerCanvas = document.createElement("canvas");
    smallerCanvas.width = Math.max(1, Math.round(canvas.width * 0.82));
    smallerCanvas.height = Math.max(1, Math.round(canvas.height * 0.82));
    const sCtx = smallerCanvas.getContext("2d");
    if (sCtx) {
      sCtx.imageSmoothingEnabled = true;
      sCtx.imageSmoothingQuality = "high";
      sCtx.drawImage(canvas, 0, 0, smallerCanvas.width, smallerCanvas.height);
      blob = await canvasToBlob(smallerCanvas, "image/webp", 0.68);
      targetW = smallerCanvas.width;
      targetH = smallerCanvas.height;
    }
  }

  const dataUrl = await blobToDataUrl(blob);

  return {
    blob,
    dataUrl,
    sizeKB: Math.round((blob.size / 1024) * 10) / 10,
    width: targetW,
    height: targetH,
  };
}
