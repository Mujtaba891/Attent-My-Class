/**
 * Image Compressor Utility
 * Compress high-res images client-side before uploading/saving to Firestore.
 */

export interface CompressionResult {
  dataUrl: string;
  originalSizeKB: number;
  compressedSizeKB: number;
  width: number;
  height: number;
}

/**
 * Compress an image File down to a maximum dimension and quality setting.
 *
 * @param file The image File object from an <input type="file">
 * @param maxWidth Max width in pixels (default: 800)
 * @param maxHeight Max height in pixels (default: 800)
 * @param initialQuality Initial compression quality from 0.1 to 1.0 (default: 0.82)
 * @returns Promise<CompressionResult> containing compressed data URL and file size stats
 */
export function compressImage(
  file: File,
  maxWidth = 800,
  maxHeight = 800,
  initialQuality = 0.82
): Promise<CompressionResult> {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Invalid file type. Please select a valid image file.'));
      return;
    }

    const originalSizeKB = Math.round(file.size / 1024);
    const reader = new FileReader();

    reader.onerror = () => reject(new Error('Failed to read image file.'));

    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image format.'));

      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // Calculate proportional aspect ratio scaling
        if (width > maxWidth || height > maxHeight) {
          const widthRatio = maxWidth / width;
          const heightRatio = maxHeight / height;
          const bestRatio = Math.min(widthRatio, heightRatio);

          width = Math.round(width * bestRatio);
          height = Math.round(height * bestRatio);
        }

        // Create canvas for pixel scaling
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable for image compression.'));
          return;
        }

        // High quality image smoothing
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Draw and compress onto canvas
        ctx.drawImage(img, 0, 0, width, height);

        let quality = initialQuality;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        let compressedSizeKB = Math.round((dataUrl.length * (3 / 4)) / 1024);

        // Iterative compression if image is still above 300KB
        if (compressedSizeKB > 300 && quality > 0.4) {
          quality = 0.65;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          compressedSizeKB = Math.round((dataUrl.length * (3 / 4)) / 1024);
        }

        resolve({
          dataUrl,
          originalSizeKB,
          compressedSizeKB,
          width,
          height
        });
      };

      img.src = event.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
}
