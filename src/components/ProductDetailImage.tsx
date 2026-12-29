import { useState } from 'react';
import { cn } from '@/lib/utils';
import { getOptimizedImageUrl, imageFallback, PRODUCT_IMAGE_SIZES } from '@/lib/imageOptimization';

interface ProductDetailImageProps {
  src: string;
  alt: string;
  isMain?: boolean;
  className?: string;
}

const ProductDetailImage = ({ src, alt, isMain = false, className }: ProductDetailImageProps) => {
  const [ready, setReady] = useState('');
  const source = getOptimizedImageUrl(src, isMain ? PRODUCT_IMAGE_SIZES.detail : PRODUCT_IMAGE_SIZES.thumbnail);
  const loaded = ready === source;

  return (
    <span className={cn('relative block overflow-hidden bg-secondary', className)}>
      {!loaded && <span className="absolute inset-0 motion-safe:animate-pulse bg-muted" />}
      <img
        key={source}
        src={source}
        alt={alt}
        loading={isMain ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onLoad={() => setReady(source)}
        onError={event => imageFallback(event.currentTarget, src)}
        className={cn(
          'relative size-full motion-safe:transition-opacity motion-safe:duration-200',
          isMain ? 'object-contain' : 'object-cover',
          loaded ? 'opacity-100' : 'opacity-0'
        )}
      />
    </span>
  );
};

export default ProductDetailImage;
