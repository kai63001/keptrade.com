import sharp from 'sharp';

export interface OptimizeImageOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
}

export interface OptimizedImage {
  buffer: Buffer;
  contentType: string;
  extension: string;
  width?: number;
  height?: number;
  originalSize: number;
  optimizedSize: number;
}

const DEFAULT_OPTIONS: Required<OptimizeImageOptions> = {
  maxWidth: 1600,
  maxHeight: 1600,
  quality: 82,
};

export async function optimizeScreenshotImage(
  input: Buffer,
  options: OptimizeImageOptions = {}
): Promise<OptimizedImage> {
  const config = { ...DEFAULT_OPTIONS, ...options };
  const originalSize = input.byteLength;

  const instance = sharp(input, { failOnError: false });
  const metadata = await instance.metadata();

  const width = metadata.width ?? config.maxWidth;
  const height = metadata.height ?? config.maxHeight;

  const resized = instance
    .rotate() // auto-orient based on EXIF
    .resize({
      width: width > config.maxWidth ? config.maxWidth : undefined,
      height: height > config.maxHeight ? config.maxHeight : undefined,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({
      quality: config.quality,
      effort: 6,
      smartSubsample: true,
    });

  const { data, info } = await resized.toBuffer({ resolveWithObject: true });

  return {
    buffer: data,
    contentType: 'image/webp',
    extension: 'webp',
    width: info.width,
    height: info.height,
    originalSize,
    optimizedSize: data.byteLength,
  };
}
