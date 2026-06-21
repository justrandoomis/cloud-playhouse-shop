## السبب الجذري بعد فحص الكود

ليست المشكلة في الصور فقط — البنية الحالية في `src/pages/Index.tsx` تُصيِّر **كل المنتجات (50-200) دفعة واحدة** في الـ DOM. كل بطاقة منتج (`ProductCard`) تحتوي على:
- `ProgressiveImage` بـ IntersectionObserver منفصل
- `useProductTranslation` (hook ترجمة) ينفذ لكل بطاقة
- `useSharedPromotions` + حسابات خصومات

مع 200 منتج = 200 observer + 200 hook ترجمة = تجمُّد عند الـ scroll وظهور skeletons طويل.

الصور أصلاً محسّنة (Supabase transform 200px WebP) — المشكلة الأساسية في **عدد العناصر** وليس حجمها.

## الخطة

### 1. Pagination تدريجي للصفحة الرئيسية (الأهم)
في `src/pages/Index.tsx`:
- إضافة state `visibleCount` يبدأ بـ **24 منتج**
- `useEffect` مع IntersectionObserver على عنصر "sentinel" في نهاية الشبكة → يزيد `visibleCount` بـ 12 كل مرة
- تطبيقها على `filteredProducts.slice(0, visibleCount)`
- عند تغيير `selectedCategory` أو `searchQuery` → إعادة `visibleCount` إلى 24
- إضافة skeleton صغير (4 بطاقات) أسفل الشبكة أثناء التحميل التدريجي

### 2. تقليل الـ skeletons الأولية
- من 20 → **8 بطاقات** (يكفي لملء أول شاشة دون استهلاك CPU)
- إزالة `delay={i * 50}` المتراكم (يصل لـ 1 ثانية تأخير على آخر بطاقة)

### 3. تحسين LCP للبانر
في `src/components/BannerCarousel.tsx`:
- البانر الأول حالياً يستخدم `BANNER_IMAGE_SIZES.desktop` (800px) دائماً — على الموبايل (619px viewport) هذا مهدر
- استخدام srcset responsive: 400w للموبايل / 800w للديسكتوب
- `LCPPreloader` الحالي مكرر مع `fetchPriority=high` داخل `<img>` → إبقاء الـ preloader فقط (يسبق React) وإزالة المنطق من الـ img، أو العكس

### 4. تأخير المكوّنات تحت الشاشة الأولى
- `DealsSection` و `BundlesSection` يصيّران فوراً ويستهلكان وقت الـ main thread
- تحويلهما لـ `React.lazy` + `Suspense` مع fallback خفيف
- إبقاء `BannerCarousel` و `CategoryFilter` فقط في الـ initial render

### 5. تحسين `ProductCard`
- تغليفه بـ `React.memo` لمنع re-render عند تغيير state غير متعلق
- `useProductTranslation` يُنفَّذ فقط عند `language !== 'ar'` (للحالة الافتراضية: لا hook = أسرع)

## التفاصيل التقنية

**الملفات المعدّلة:**
- `src/pages/Index.tsx` — pagination + lazy sections + تقليل skeleton
- `src/components/ProductCard.tsx` — `React.memo` + شرط الترجمة
- `src/components/BannerCarousel.tsx` — srcset responsive
- `src/components/LCPPreloader.tsx` — توحيد منطق الـ preload (اختياري)

**ما لن نلمسه:**
- منطق Supabase / pagination في الـ backend (50-200 منتج لا تحتاج server-side pagination، الـ payload صغير)
- نظام الـ image optimization الحالي (يعمل جيداً)
- WebP/AVIF تحويل — Supabase transform يخرج WebP تلقائياً بالفعل

## النتيجة المتوقعة
- أول render: 8 skeletons → 24 بطاقة فعلية (بدل 200)
- scroll سلس بدون تجمُّد، تحميل تدريجي 12 بطاقة كل مرة
- LCP أسرع 30-50% على الموبايل عبر srcset
- استهلاك ذاكرة وCPU أقل بكثير
