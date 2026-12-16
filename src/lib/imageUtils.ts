/**
 * Compresses and resizes an image File client-side into a lightweight data URL
 * (WebP with JPEG fallback) so mobile camera photos upload quickly and reliably
 * without hitting Next.js request body size limits.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read selected file."));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (!file.type.startsWith("image/")) {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const { width, height } = img;
        const scale = Math.min(1, maxDimension / Math.max(width, height));
        const targetWidth = Math.max(1, Math.round(width * scale));
        const targetHeight = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        // Prefer WebP for smaller payload; browsers fall back to PNG if unsupported
        const compressedWebp = canvas.toDataURL("image/webp", quality);
        if (compressedWebp.startsWith("data:image/webp")) {
          resolve(
            compressedWebp.length < dataUrl.length ? compressedWebp : dataUrl
          );
          return;
        }

        const compressedJpeg = canvas.toDataURL("image/jpeg", quality);
        resolve(
          compressedJpeg.length < dataUrl.length ? compressedJpeg : dataUrl
        );
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function isVideoMediaUrl(url: string): boolean {
  if (!url) return false;
  return (
    url.startsWith("data:video/") ||
    url.includes("/video/upload/") ||
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url)
  );
}
