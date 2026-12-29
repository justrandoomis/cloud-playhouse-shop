import { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Copy, Sparkles } from 'lucide-react';
import { useBanners } from '@/hooks/useBanners';
import { useStore } from '@/context/StoreContext';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/context/LanguageContext';
import { generateSrcSet, getOptimizedImageUrl, imageFallback } from '@/lib/imageOptimization';
import type { Product } from '@/types';

export default function BannerCarousel({ onViewDetails }: { onViewDetails: (item: Product) => void }) {
  const { banners, loading } = useBanners();
  const { products, productsLoading } = useStore();
  const { toast } = useToast();
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const active = banners.filter(b => b.isActive);
  const banner = active[index] ?? active[0];

  if (loading) return <div className="banner-loading mb-4 animate-pulse rounded-3xl bg-muted sm:h-[255px] lg:h-[300px]" />;
  if (!banner) return null;

  const link = banner.linkUrl?.trim() ?? '';
  const productId = link.startsWith('product:') ? link.slice(8) : null;
  const product = products.find(p => p.id === productId);
  const coupon = link.startsWith('coupon:') ? link.slice(7) : null;
  const external = /^https?:\/\//i.test(link) || /^\/(?![/\\])/.test(link);
  const action = 'inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#a2edfa] px-3 text-xs sm:gap-2 sm:text-sm font-bold text-[#0d1b38] transition-colors hover:bg-white sm:px-6';
  const arrow = <ArrowLeft size={18} className="ltr:rotate-180" />;

  async function copyCoupon() {
    if (!coupon) return;
    try {
      await navigator.clipboard.writeText(coupon);
      toast({ title: t('copied'), description: coupon });
    } catch {
      toast({ title: t('copyCoupon'), description: coupon });
    }
  }

  return (
    <section className="relative mb-4 overflow-hidden rounded-3xl border border-white/10 bg-[#29183b] text-white sm:flex sm:min-h-[255px] sm:flex-row-reverse lg:min-h-[300px]" aria-label={t('picks')}>
      <div className="relative aspect-[2.65] sm:aspect-auto sm:w-[65%] sm:shrink-0">
        <img key={banner.id} src={getOptimizedImageUrl(banner.imageUrl, { width: 960 })}
          srcSet={generateSrcSet(banner.imageUrl, [480, 800, 1200, 1600]) || undefined}
          sizes="(min-width: 1280px) 790px, (min-width: 640px) 64vw, 100vw"
          alt="" width={960} height={360} loading="eager"
          onError={event => imageFallback(event.currentTarget, banner.imageUrl)}
          className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#29183b] via-transparent via-30% to-transparent sm:ltr:bg-gradient-to-r sm:rtl:bg-gradient-to-l sm:via-transparent" />
      </div>
      <div className="flex min-h-[84px] grow items-center justify-between gap-2 px-4 pb-4 sm:flex-col sm:items-start sm:justify-center sm:gap-5 sm:px-7 sm:py-9 lg:px-10">
        <div className="min-w-0">
          <p className="mb-1.5 hidden items-center gap-2 sm:flex text-xs font-bold text-[#ffc8e5] sm:mb-4 sm:text-base">
            <Sparkles size={17} /> {t('picks')}
          </p>
          <h2 className="text-start text-[17px] font-extrabold leading-snug sm:text-3xl lg:text-[42px] lg:leading-[1.12]">
            <bdi>{banner.title}</bdi>
          </h2>
          {banner.subtitle && !productId && <p className="mt-2 text-sm text-white/90">{banner.subtitle}</p>}
        </div>
        {product && <button className={action} onClick={() => onViewDetails(product)}>
          <span className="absolute inset-0" aria-hidden />{t('viewProduct')} {arrow}
        </button>}
        {productId && !product && !productsLoading && <a href="#catalog" className={action}><span aria-hidden className="absolute inset-0" />{t('browseProducts')} {arrow}</a>}
        {coupon && <button className={action} onClick={copyCoupon}><Copy size={16} />{t('copyCoupon')}</button>}
        {external && <a href={link} className={action}><span aria-hidden className="absolute inset-0" />{t('showMore')} {arrow}</a>}
      </div>

      {active.length > 1 && (
        <div className="absolute end-3 top-3 flex gap-2" dir="ltr">
          <button className="rounded-full bg-black/75 p-2" aria-label={t('previous')} onClick={() => setIndex((index + active.length - 1) % active.length)}><ChevronLeft size={20} /></button>
          <button className="rounded-full bg-black/75 p-2" aria-label={t('next')} onClick={() => setIndex((index + 1) % active.length)}><ChevronRight size={20} /></button>
        </div>
      )}
    </section>
  );
}
