import { useEffect } from 'react';
import { useBanners } from '@/hooks/useBanners';

/**
 * LCP Preloader Component
 * Preloads the first banner image to improve Largest Contentful Paint (LCP)
 * This component renders nothing visible but injects a preload link in the head
 */
const LCPPreloader = () => {
  const { banners } = useBanners();
  
  useEffect(() => {
    // Get the first active banner
    const firstActiveBanner = banners.find(b => b.isActive);
    
    if (firstActiveBanner?.imageUrl) {
      // Check if preload link already exists
      const existingPreload = document.querySelector(`link[href="${firstActiveBanner.imageUrl}"]`);
      
      if (!existingPreload) {
        // Create and inject preload link for LCP image
        const preloadLink = document.createElement('link');
        preloadLink.rel = 'preload';
        preloadLink.as = 'image';
        preloadLink.href = firstActiveBanner.imageUrl;
        preloadLink.fetchPriority = 'high';
        document.head.appendChild(preloadLink);
        
        // Cleanup on unmount
        return () => {
          if (preloadLink.parentNode) {
            preloadLink.parentNode.removeChild(preloadLink);
          }
        };
      }
    }
  }, [banners]);

  // This component renders nothing
  return null;
};

export default LCPPreloader;
