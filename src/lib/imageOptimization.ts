/**
 * Image Optimization Utilities
 * Uses Supabase Storage image transformations for WebP format and resizing
 */

interface ImageOptions {
  width?: number;
  height?: number;
  quality?: number;
}

/**
 * Checks if the URL is a Supabase storage URL
 */
export const isSupabaseStorageUrl = (url: string): boolean => {
  if (!url) return false;
  return url.includes('supabase.co/storage');
};

/**
 * Supported formats for Supabase image transformations
 * AVIF and some other formats are not supported by the render/image endpoint
 */
const SUPPORTED_TRANSFORM_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

/**
 * Gets the file extension from a URL
 */
const getFileExtension = (url: string): string => {
  try {
    const pathname = new URL(url).pathname;
    const ext = pathname.split('.').pop()?.toLowerCase() || '';
    return ext;
  } catch {
    return '';
  }
};

/**
 * Checks if the image format supports transformations
 */
export const supportsTransformation = (url: string): boolean => {
  if (!url) return false;
  const ext = getFileExtension(url);
  return SUPPORTED_TRANSFORM_EXTENSIONS.includes(ext);
};

/**
 * Transforms a Supabase storage URL to use image optimization
 * Returns original URL if transformation not supported
 * @param url - Original image URL
 * @param options - Transformation options
 * @returns Optimized image URL or original if not supported
 */
export const getOptimizedImageUrl = (
  url: string,
  options: ImageOptions = {}
): string => {
  if (!url) return url;
  
  // Only transform Supabase storage URLs with supported formats
  if (!isSupabaseStorageUrl(url) || !supportsTransformation(url)) {
    return url; // Return original URL for unsupported formats
  }

  const { width, height, quality = 75 } = options;
  
  // Build transformation parameters
  const params = new URLSearchParams();
  if (width) params.set('width', width.toString());
  if (height) params.set('height', height.toString());
  params.set('quality', quality.toString());
  
  // Replace /object/ with /render/image/ for transformations
  const transformedUrl = url.replace(
    '/storage/v1/object/public/',
    '/storage/v1/render/image/public/'
  );
  
  return `${transformedUrl}?${params.toString()}`;
};

/**
 * Generates srcset for responsive images
 * Only for supported formats, returns empty string otherwise
 */
export const generateSrcSet = (
  url: string,
  sizes: number[] = [150, 200, 300]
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
 * Product image sizes - optimized for actual display sizes
 */
export const PRODUCT_IMAGE_SIZES = {
  thumbnail: { width: 100, height: 100 },
  card: { width: 200, height: 200 },      // Reduced from 300
  detail: { width: 400, height: 400 },    // Reduced from 600
  full: { width: 600, height: 600 },      // Reduced from 800
};

/**
 * Banner image sizes - optimized for actual display
 */
export const BANNER_IMAGE_SIZES = {
  mobile: { width: 400, height: 150 },    // Reduced significantly
  tablet: { width: 600, height: 225 },
  desktop: { width: 800, height: 300 },   // Reduced from 1200
};
