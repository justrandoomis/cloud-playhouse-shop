import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { getOptimizedImageUrl, PRODUCT_IMAGE_SIZES } from '@/lib/imageOptimization';

interface ProductDetailImageProps {
  src: string;
  alt: string;
  isMain?: boolean;
  onClick?: () => void;
  className?: string;
}

const isVideoUrl = (url: string): boolean => {
  if (!url) return false;
  const videoExtensions = ['.mp4', '.webm', '.ogg', '.mov'];
  const lowerUrl = url.toLowerCase();
  return videoExtensions.some(ext => lowerUrl.includes(ext));
};

const ProductDetailImage = ({
  src,
  alt,
  isMain = false,
  onClick,
  className,
}: ProductDetailImageProps) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(src);

  useEffect(() => {
    setIsLoaded(false);
    setCurrentSrc(src);
  }, [src]);

  const isVideo = isVideoUrl(currentSrc);

  const optimizedSrc = isVideo ? currentSrc : (isMain 
    ? getOptimizedImageUrl(currentSrc, PRODUCT_IMAGE_SIZES.detail)
    : getOptimizedImageUrl(currentSrc, PRODUCT_IMAGE_SIZES.thumbnail));

  const handleError = () => {
    if (currentSrc !== src) {
      setCurrentSrc(src);
    }
    setIsLoaded(true);
  };

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-secondary/20',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      {/* Shimmer placeholder */}
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-500 z-10',
          isLoaded ? 'opacity-0 pointer-events-none' : 'opacity-100'
        )}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
        <div 
          className="absolute inset-0 opacity-30"
          style={{
            background: `
              radial-gradient(circle at 40% 40%, hsl(var(--primary) / 0.4) 0%, transparent 50%),
              radial-gradient(circle at 60% 60%, hsl(var(--accent) / 0.3) 0%, transparent 50%)
            `,
            filter: 'blur(20px)',
          }}
        />
      </div>

      {isVideo ? (
        <video
          src={currentSrc}
          controls={isMain}
          muted
          playsInline
          autoPlay={isMain}
          loop
          onLoadedData={() => setIsLoaded(true)}
          onError={handleError}
          className={cn(
            'w-full h-full transition-all duration-700',
            isMain ? 'object-contain p-2' : 'object-cover',
            isLoaded 
              ? 'opacity-100 blur-0 scale-100' 
              : 'opacity-0 blur-sm scale-105'
          )}
        />
      ) : (
        <img
          src={optimizedSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setIsLoaded(true)}
          onError={handleError}
          className={cn(
            'w-full h-full transition-all duration-700',
            isMain ? 'object-contain p-2' : 'object-contain p-1',
            isLoaded 
              ? 'opacity-100 blur-0 scale-100' 
              : 'opacity-0 blur-sm scale-105'
          )}
        />
      )}
    </div>
  );
};

export default ProductDetailImage;
