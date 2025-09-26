import sharp from 'sharp';

// Magic numbers (file signatures) for common image formats
const IMAGE_MAGIC_NUMBERS = {
  'image/jpeg': [
    Buffer.from([0xFF, 0xD8, 0xFF]), // JPEG
  ],
  'image/png': [
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), // PNG
  ],
  'image/gif': [
    Buffer.from([0x47, 0x49, 0x46, 0x38]), // GIF87a
    Buffer.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]), // GIF89a
  ],
  'image/webp': [
    Buffer.from([0x52, 0x49, 0x46, 0x46]), // RIFF
    Buffer.from([0x57, 0x45, 0x42, 0x50]), // WEBP
  ],
  'image/bmp': [
    Buffer.from([0x42, 0x4D]), // BMP
  ],
  'image/tiff': [
    Buffer.from([0x49, 0x49, 0x2A, 0x00]), // TIFF (little endian)
    Buffer.from([0x4D, 0x4D, 0x00, 0x2A]), // TIFF (big endian)
  ],
  'image/svg+xml': [
    Buffer.from([0x3C, 0x73, 0x76, 0x67]), // <svg
  ],
  'image/x-icon': [
    Buffer.from([0x00, 0x00, 0x01, 0x00]), // ICO
  ],
};

// Allowed MIME types for upload
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/bmp',
  'image/tiff',
  'image/svg+xml',
  'image/x-icon',
]);

// File extensions to MIME type mapping
const EXTENSION_TO_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.tiff': 'image/tiff',
  '.tif': 'image/tiff',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

/**
 * Validate that a file is actually an image using magic number checking
 */
export async function validateImageFile(file: File): Promise<{
  isValid: boolean;
  mimeType: string;
  error?: string;
}> {
  try {
    // Check file extension
    const fileName = file.name.toLowerCase();
    const extension = Object.keys(EXTENSION_TO_MIME).find(ext => fileName.endsWith(ext));

    if (!extension) {
      return {
        isValid: false,
        mimeType: '',
        error: 'Invalid file extension. Only image files are allowed.',
      };
    }

    // Check MIME type from extension
    const expectedMimeType = EXTENSION_TO_MIME[extension as keyof typeof EXTENSION_TO_MIME];

    // Check file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return {
        isValid: false,
        mimeType: expectedMimeType,
        error: 'File size exceeds maximum limit of 10MB.',
      };
    }

    // Check MIME type from file object
    if (!file.type || !ALLOWED_MIME_TYPES.has(file.type)) {
      return {
        isValid: false,
        mimeType: file.type,
        error: 'Invalid MIME type. Only image files are allowed.',
      };
    }

    // Verify MIME type matches extension
    if (file.type !== expectedMimeType) {
      return {
        isValid: false,
        mimeType: file.type,
        error: 'File extension does not match file content type.',
      };
    }

    // Read file header for magic number verification
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Check magic numbers
    const magicNumbers = IMAGE_MAGIC_NUMBERS[expectedMimeType as keyof typeof IMAGE_MAGIC_NUMBERS];
    if (!magicNumbers) {
      return {
        isValid: false,
        mimeType: expectedMimeType,
        error: 'Unsupported image format.',
      };
    }

    let magicNumberMatch = false;
    for (const magic of magicNumbers) {
      if (buffer.length >= magic.length && buffer.subarray(0, magic.length).equals(magic)) {
        magicNumberMatch = true;
        break;
      }
    }

    if (!magicNumberMatch) {
      return {
        isValid: false,
        mimeType: expectedMimeType,
        error: 'File content does not match expected image format.',
      };
    }

    // Additional validation using Sharp for images that support it
    if (expectedMimeType !== 'image/svg+xml' && expectedMimeType !== 'image/x-icon') {
      try {
        const metadata = await sharp(buffer).metadata();

        // Basic validation of image properties
        if (!metadata.width || !metadata.height) {
          return {
            isValid: false,
            mimeType: expectedMimeType,
            error: 'Invalid image dimensions.',
          };
        }

        // Check for reasonable image dimensions
        if (metadata.width > 10000 || metadata.height > 10000) {
          return {
            isValid: false,
            mimeType: expectedMimeType,
            error: 'Image dimensions exceed maximum allowed size (10,000px).',
          };
        }

        // Check for valid pixel count (prevent memory issues)
        const pixelCount = metadata.width * metadata.height;
        if (pixelCount > 100000000) { // 100 million pixels
          return {
            isValid: false,
            mimeType: expectedMimeType,
            error: 'Image resolution is too large.',
          };
        }

      } catch (sharpError) {
        return {
          isValid: false,
          mimeType: expectedMimeType,
          error: 'Invalid image file or corrupted image data.',
        };
      }
    }

    // Special validation for SVG files
    if (expectedMimeType === 'image/svg+xml') {
      const content = buffer.toString('utf-8');
      if (!content.includes('<svg')) {
        return {
          isValid: false,
          mimeType: expectedMimeType,
          error: 'Invalid SVG file format.',
        };
      }
    }

    return {
      isValid: true,
      mimeType: expectedMimeType,
    };

  } catch (error) {
    return {
      isValid: false,
      mimeType: '',
      error: 'Failed to validate image file.',
    };
  }
}

/**
 * Validate multiple image files for upload
 */
export async function validateImageFiles(files: File[]): Promise<{
  isValid: boolean;
  validFiles: File[];
  errors: string[];
}> {
  const validFiles: File[] = [];
  const errors: string[] = [];

  // Check number of files (max 10 files per upload)
  if (files.length > 10) {
    errors.push('Maximum 10 files can be uploaded at once.');
    return {
      isValid: false,
      validFiles: [],
      errors,
    };
  }

  // Validate each file
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const validation = await validateImageFile(file);

    if (validation.isValid) {
      validFiles.push(file);
    } else {
      errors.push(`File "${file.name}": ${validation.error || 'Invalid image file'}`);
    }
  }

  return {
    isValid: errors.length === 0,
    validFiles,
    errors,
  };
}

/**
 * Get allowed file extensions for upload
 */
export function getAllowedImageExtensions(): string[] {
  return Object.keys(EXTENSION_TO_MIME);
}

/**
 * Get allowed MIME types for upload
 */
export function getAllowedImageMimeTypes(): string[] {
  return Array.from(ALLOWED_MIME_TYPES);
}