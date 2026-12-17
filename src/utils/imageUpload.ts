export interface ImageUploadResult {
  dataUrl?: string;
  error?: string;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB input guard

/**
 * Validates and compresses an uploaded image file on an offscreen canvas
 * so it persists reliably within browser localStorage limits (~40–90 KB JPEG).
 */
export function processImageUpload(
  file: File,
  maxWidth = 800,
  quality = 0.78
): Promise<ImageUploadResult> {
  return new Promise((resolve) => {
    if (!ALLOWED_TYPES.has(file.type)) {
      resolve({ error: 'Please upload a JPG, PNG, or WebP image file.' });
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      resolve({ error: 'Image must be smaller than 10 MB.' });
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      resolve({ error: 'Unable to read the selected file. Please try another image.' });
    };

    reader.onload = () => {
      const rawResult = typeof reader.result === 'string' ? reader.result : '';
      if (!rawResult) {
        resolve({ error: 'Unable to load image data.' });
        return;
      }

      const img = new Image();
      img.onerror = () => {
        resolve({ error: 'The selected file is not a valid image.' });
      };
      img.onload = () => {
        try {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const targetW = Math.max(1, Math.round(img.width * scale));
          const targetH = Math.max(1, Math.round(img.height * scale));

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve({ dataUrl: rawResult });
            return;
          }

          ctx.fillStyle = '#F2EFE8';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve({ dataUrl: compressed });
        } catch {
          resolve({ error: 'Could not process image. Please try another file.' });
        }
      };
      img.src = rawResult;
    };

    reader.readAsDataURL(file);
  });
}
