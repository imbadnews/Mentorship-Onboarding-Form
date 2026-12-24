import { FIELD_LIMITS } from '../constants/formOptions';
import type { CvAttachmentDraft } from '../types/mentor';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Compresses a portrait photo client-side so it fits safely inside a free-tier
 * Firestore document (capped well below 120 KB data URL) while staying crisp.
 */
export async function compressPortraitPhoto(file: File): Promise<{
  fileName: string;
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
}> {
  if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Please choose a JPG, PNG, or WebP photograph.');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Photograph must be smaller than 15 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Could not read the selected image.'));
      element.src = objectUrl;
    });

    const maxDimension = 360;
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas image processing is unavailable in this browser.');
    }

    // Fill white behind transparent PNGs before JPEG export
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let quality = 0.82;
    let dataUrl = canvas.toDataURL('image/jpeg', quality);
    while (dataUrl.length > 98000 && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > FIELD_LIMITS.photoThumbnailDataUrl) {
      throw new Error('Could not compress this image small enough. Please paste a photo link instead.');
    }

    const base64Part = dataUrl.split(',')[1] || '';
    const compressedBytes = Math.round((base64Part.length * 3) / 4);

    return {
      fileName: file.name,
      dataUrl,
      originalBytes: file.size,
      compressedBytes,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Reads a PDF CV file. If <= 380 KB, encodes it for free direct storage in
 * Firestore's attachments/cv subcollection; otherwise returns metadata only
 * so the mentor can attach a Google Drive / Dropbox link.
 */
export async function readCvPdf(file: File): Promise<{
  fileName: string;
  sizeBytes: number;
  attachment: CvAttachmentDraft | null;
  tooLargeForDirectStorage: boolean;
}> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  if (!isPdf) {
    throw new Error('Please upload your CV in PDF format (.pdf).');
  }
  if (file.size === 0) {
    throw new Error('The selected PDF file appears to be empty.');
  }

  if (file.size > FIELD_LIMITS.maxCvBytes) {
    return {
      fileName: file.name,
      sizeBytes: file.size,
      attachment: null,
      tooLargeForDirectStorage: true,
    };
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read PDF file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read PDF file.'));
    reader.readAsDataURL(file);
  });

  if (dataUrl.length > 520000) {
    return {
      fileName: file.name,
      sizeBytes: file.size,
      attachment: null,
      tooLargeForDirectStorage: true,
    };
  }

  return {
    fileName: file.name,
    sizeBytes: file.size,
    attachment: {
      fileName: file.name,
      mimeType: 'application/pdf',
      sizeBytes: file.size,
      dataUrl,
    },
    tooLargeForDirectStorage: false,
  };
}
