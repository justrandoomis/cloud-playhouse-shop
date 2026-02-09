/**
 * Image Optimization Utilities
 * Uses Supabase Storage image transformations for WebP format and resizing
 */

const SUPABASE_STORAGE_URL = 'https://mlfsjbydfnlwjmctvjww.supabase.co/storage/v1';

interface ImageOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'webp' | 'origin';
}

/**
 * Checks if the URL is a Supabase storage URL
 */
export const isSupabaseStorageUrl = (url: string): boolean => {
  return url.includes('supabase.co/storage');
};

/**
 * Supported formats for Supabase image transformations
 * AVIF and some other formats are not supported by the render/image endpoint
 */
const SUPPORTED_TRANSFORM_FORMATS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

/**
 * Checks if the image format supports transformations
 */
export const supportsTransformation = (url: string): boolean => {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return SUPPORTED_TRANSFORM_FORMATS.some(format => lowerUrl.includes(format));
};

/**
 * Transforms a Supabase storage URL to use image optimization
 * @param url - Original image URL
 * @param options - Transformation options
 * @returns Optimized image URL
 */
export const getOptimizedImageUrl = (
  url: string,
  options: ImageOptions = {}
): string => {
  if (!url) return url;
  
  // Only transform Supabase storage URLs with supported formats
  if (!isSupabaseStorageUrl(url) || !supportsTransformation(url)) {
    return url;
  }

  const { width, height, quality = 80, format = 'webp' } = options;
  
  // Build transformation parameters
  const params = new URLSearchParams();
  if (width) params.set('width', width.toString());
  if (height) params.set('height', height.toString());
  params.set('quality', quality.toString());
  if (format === 'webp') params.set('format', 'webp');
  
  // Replace /object/ with /render/image/ for transformations
  const transformedUrl = url.replace(
    '/storage/v1/object/public/',
    '/storage/v1/render/image/public/'
  );
  
  return `${transformedUrl}?${params.toString()}`;
};

/**
 * Generates srcset for responsive images
 * @param url - Original image URL
 * @param sizes - Array of widths for srcset
 * @returns srcset string
 */
export const generateSrcSet = (
  url: string,
  sizes: number[] = [320, 640, 768, 1024, 1280]
): string => {
  // Only generate srcSet for supported formats
  if (!url || !isSupabaseStorageUrl(url) || !supportsTransformation(url)) {
    return '';
  }
  
  return sizes
    .map(size => `${getOptimizedImageUrl(url, { width: size })} ${size}w`)
    .join(', ');
};

/**
 * Product image sizes for different viewports
 */
export const PRODUCT_IMAGE_SIZES = {
  thumbnail: { width: 150, height: 150 },
  card: { width: 300, height: 300 },
  detail: { width: 600, height: 600 },
  full: { width: 800, height: 800 },
};

/**
 * Banner image sizes for different viewports
 */
export const BANNER_IMAGE_SIZES = {
  mobile: { width: 768, height: 288 },
  tablet: { width: 1024, height: 384 },
  desktop: { width: 1200, height: 450 },
};
