import { useState } from 'react';
import { cn } from '@/lib/utils';
import { imageFallback } from '@/lib/imageOptimization';

interface ProgressiveImageProps {
  src: string;
  original?: string;
  srcSet?: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  placeholderColor?: string;
  onLoad?: () => void;
}

export default function ProgressiveImage({ src, original, srcSet, alt, width, height, className, placeholderColor, onLoad }: ProgressiveImageProps) {
  const [loaded, setLoaded] = useState('');
  return (
    <div className={cn('relative overflow-hidden bg-secondary', className)} style={{ backgroundColor: placeholderColor }}>
      <img key={src} src={src} srcSet={srcSet} sizes={srcSet ? '(min-width:1280px) 230px, (min-width:1024px) 24vw, (min-width:640px) 32vw, 46vw' : undefined} alt={alt} width={width} height={height} loading="lazy" decoding="async"
        onLoad={() => { setLoaded(src); onLoad?.(); }}
        onError={event => imageFallback(event.currentTarget, original)}
        className={cn('size-full object-cover transition-opacity', loaded !== src && 'opacity-0')} />
    </div>
  );
}
