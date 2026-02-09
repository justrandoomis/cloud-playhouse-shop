import { Skeleton } from '@/components/ui/skeleton';

interface ProductCardSkeletonProps {
  delay?: number;
}

const ProductCardSkeleton = ({ delay = 0 }: ProductCardSkeletonProps) => {
  return (
    <div 
      className="bg-card border border-border/50 overflow-hidden animate-pulse"
      style={{
        borderRadius: '30px 30px 60% 60% / 30px 30px 40px 40px',
        animationDelay: `${delay}ms`,
      }}
    >
      {/* Image skeleton */}
      <div className="aspect-square bg-secondary/40" />
      
      {/* Content skeleton */}
      <div className="p-2 sm:p-4 space-y-2">
        {/* Category */}
        <Skeleton className="h-5 w-16 rounded-full" />
        
        {/* Title */}
        <Skeleton className="h-5 w-3/4" />
        
        {/* Description (hidden on mobile) */}
        <div className="hidden sm:block space-y-1">
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </div>
        
        {/* Price and button */}
        <div className="flex items-center justify-between pt-2">
          <Skeleton className="h-6 w-20" />
          <Skeleton className="h-7 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
};

export default ProductCardSkeleton;
