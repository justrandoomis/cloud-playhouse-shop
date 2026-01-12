import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { clearProductTranslationCache } from '@/hooks/useProductTranslation';
import { clearCategoryTranslationCache } from '@/hooks/useCategoryTranslation';
import { clearVariantTranslationCache } from '@/hooks/useVariantTranslation';

export type Language = 'ar' | 'ku' | 'en';

interface Translations {
  [key: string]: {
    ar: string;
    ku: string;
    en: string;
  };
}

export const translations: Translations = {
  // Header
  'search': { ar: 'البحث...', ku: 'گەڕان...', en: 'Search...' },
  'myAccount': { ar: 'حسابي', ku: 'هەژمارەکەم', en: 'My Account' },
  'myOrders': { ar: 'طلباتي', ku: 'داواکاریەکانم', en: 'My Orders' },
  'favorites': { ar: 'المفضلة', ku: 'دڵخوازەکان', en: 'Favorites' },
  'addresses': { ar: 'العناوين', ku: 'ناونیشانەکان', en: 'Addresses' },
  'controlPanel': { ar: 'لوحة التحكم', ku: 'پانێڵی کۆنترۆڵ', en: 'Control Panel' },
  'logout': { ar: 'تسجيل الخروج', ku: 'چوونەدەرەوە', en: 'Logout' },
  'login': { ar: 'تسجيل الدخول', ku: 'چوونەژوورەوە', en: 'Login' },
  'notifications': { ar: 'الإشعارات', ku: 'ئاگاداریەکان', en: 'Notifications' },
  'noNotifications': { ar: 'لا توجد إشعارات', ku: 'هیچ ئاگاداریەک نییە', en: 'No notifications' },
  'readAll': { ar: 'قراءة الكل', ku: 'خوێندنەوەی هەموو', en: 'Read all' },
  
  // Products
  'addToCart': { ar: 'أضف إلى السلة', ku: 'زیادکردن بۆ سەبەتە', en: 'Add to Cart' },
  'addedToCart': { ar: 'تمت الإضافة للسلة', ku: 'زیادکرا بۆ سەبەتە', en: 'Added to cart' },
  'outOfStock': { ar: 'نفذ المخزون', ku: 'کۆگا بەتاڵە', en: 'Out of Stock' },
  'inStock': { ar: 'متوفر', ku: 'بەردەستە', en: 'In Stock' },
  'pieces': { ar: 'قطعة', ku: 'دانە', en: 'pieces' },
  'price': { ar: 'السعر', ku: 'نرخ', en: 'Price' },
  'currency': { ar: 'د.ع', ku: 'د.ع', en: 'IQD' },
  'color': { ar: 'اللون', ku: 'ڕەنگ', en: 'Color' },
  'size': { ar: 'المقاس', ku: 'قەبارە', en: 'Size' },
  'selectColor': { ar: 'اختر اللون', ku: 'ڕەنگ هەڵبژێرە', en: 'Select Color' },
  'selectOption': { ar: 'اختر الخيار', ku: 'هەڵبژاردەیەک هەڵبژێرە', en: 'Select Option' },
  'selectSize': { ar: 'اختر المقاس', ku: 'قەبارە هەڵبژێرە', en: 'Select Size' },
  'showMore': { ar: 'عرض المزيد', ku: 'زیاتر ببینە', en: 'Show More' },
  'showLess': { ar: 'عرض أقل', ku: 'کەمتر ببینە', en: 'Show Less' },
  'onlyLeft': { ar: 'متبقي فقط', ku: 'تەنها ماوە', en: 'only left' },
  'available': { ar: 'متوفر في المخزون', ku: 'لە کۆگادا بەردەستە', en: 'In stock' },
  'quantity': { ar: 'الكمية', ku: 'بڕ', en: 'Quantity' },
  'adding': { ar: 'جاري الإضافة...', ku: 'زیادکردن...', en: 'Adding...' },
  'inCart': { ar: 'في السلة', ku: 'لە سەبەتە', en: 'In cart' },
  'dragToClose': { ar: 'اسحب للأسفل للإغلاق', ku: 'بۆ داخستن ڕابکێشە خوارەوە', en: 'Drag down to close' },
  'soldOut': { ar: 'نفد', ku: 'نەما', en: 'Sold out' },
  'favorite': { ar: 'مفضل', ku: 'دڵخواز', en: 'Favorite' },
  'addFavorite': { ar: 'المفضلة', ku: 'دڵخوازەکان', en: 'Favorites' },
  'allProducts': { ar: 'جميع المنتجات', ku: 'هەموو بەرهەمەکان', en: 'All Products' },
  'products': { ar: 'منتج', ku: 'بەرهەم', en: 'products' },
  'noProducts': { ar: 'لا توجد منتجات', ku: 'هیچ بەرهەمێک نییە', en: 'No products' },
  
  // Categories
  'allCategories': { ar: 'جميع الأقسام', ku: 'هەموو بەشەکان', en: 'All Categories' },
  
  // Cart
  'cart': { ar: 'السلة', ku: 'سەبەتە', en: 'Cart' },
  'cartEmpty': { ar: 'السلة فارغة', ku: 'سەبەتە بەتاڵە', en: 'Cart is empty' },
  'total': { ar: 'المجموع', ku: 'کۆی گشتی', en: 'Total' },
  'subtotal': { ar: 'المجموع الفرعي', ku: 'کۆی لاوەکی', en: 'Subtotal' },
  'deliveryFee': { ar: 'رسوم التوصيل', ku: 'کرێی گەیاندن', en: 'Delivery Fee' },
  'checkout': { ar: 'إتمام الطلب', ku: 'تەواوکردنی داواکاری', en: 'Checkout' },
  'continueShopping': { ar: 'متابعة التسوق', ku: 'بەردەوامبوون لە کڕین', en: 'Continue Shopping' },
  
  // Order
  'orderPlaced': { ar: 'تم الطلب بنجاح', ku: 'داواکاری سەرکەوتوو بوو', en: 'Order placed successfully' },
  'orderNumber': { ar: 'رقم الطلب', ku: 'ژمارەی داواکاری', en: 'Order Number' },
  'orderDate': { ar: 'تاريخ الطلب', ku: 'بەرواری داواکاری', en: 'Order Date' },
  'orderStatus': { ar: 'حالة الطلب', ku: 'بارودۆخی داواکاری', en: 'Order Status' },
  'pending': { ar: 'قيد الانتظار', ku: 'چاوەڕوانی', en: 'Pending' },
  'processing': { ar: 'قيد المعالجة', ku: 'لە ڕێکخستندایە', en: 'Processing' },
  'shipped': { ar: 'تم الشحن', ku: 'نێردرا', en: 'Shipped' },
  'delivered': { ar: 'تم التوصيل', ku: 'گەیەندرا', en: 'Delivered' },
  'cancelled': { ar: 'ملغي', ku: 'هەڵوەشاوەتەوە', en: 'Cancelled' },
  'returned': { ar: 'مرتجع', ku: 'گەڕێندراوەتەوە', en: 'Returned' },
  
  // Customer info
  'fullName': { ar: 'الاسم الكامل', ku: 'ناوی تەواو', en: 'Full Name' },
  'phone': { ar: 'رقم الهاتف', ku: 'ژمارەی تەلەفۆن', en: 'Phone' },
  'province': { ar: 'المحافظة', ku: 'پارێزگا', en: 'Province' },
  'address': { ar: 'العنوان', ku: 'ناونیشان', en: 'Address' },
  'nearestLandmark': { ar: 'أقرب نقطة دالة', ku: 'نزیکترین شوێنی دیار', en: 'Nearest Landmark' },
  'notes': { ar: 'ملاحظات', ku: 'تێبینیەکان', en: 'Notes' },
  
  // Auth
  'signIn': { ar: 'تسجيل الدخول', ku: 'چوونەژوورەوە', en: 'Sign In' },
  'signUp': { ar: 'إنشاء حساب', ku: 'دروستکردنی هەژمار', en: 'Sign Up' },
  'email': { ar: 'البريد الإلكتروني', ku: 'ئیمەیڵ', en: 'Email' },
  'password': { ar: 'كلمة المرور', ku: 'وشەی نهێنی', en: 'Password' },
  'forgotPassword': { ar: 'نسيت كلمة المرور؟', ku: 'وشەی نهێنیت بیرچووەتەوە؟', en: 'Forgot Password?' },
  
  // Profile
  'profile': { ar: 'الملف الشخصي', ku: 'پڕۆفایل', en: 'Profile' },
  'editProfile': { ar: 'تعديل الملف', ku: 'دەستکاری پڕۆفایل', en: 'Edit Profile' },
  'saveChanges': { ar: 'حفظ التغييرات', ku: 'پاشەکەوتکردنی گۆڕانکاریەکان', en: 'Save Changes' },
  
  // Support
  'support': { ar: 'الدعم', ku: 'یارمەتی', en: 'Support' },
  'sendMessage': { ar: 'إرسال رسالة', ku: 'ناردنی پەیام', en: 'Send Message' },
  'typeMessage': { ar: 'اكتب رسالتك...', ku: 'پەیامەکەت بنووسە...', en: 'Type your message...' },
  
  // Common
  'welcome': { ar: 'مرحباً بك!', ku: 'بەخێربێیت!', en: 'Welcome!' },
  'loading': { ar: 'جاري التحميل...', ku: 'بارکردن...', en: 'Loading...' },
  'error': { ar: 'خطأ', ku: 'هەڵە', en: 'Error' },
  'success': { ar: 'تم بنجاح', ku: 'سەرکەوتوو بوو', en: 'Success' },
  'cancel': { ar: 'إلغاء', ku: 'پاشگەزبوونەوە', en: 'Cancel' },
  'confirm': { ar: 'تأكيد', ku: 'دڵنیاکردنەوە', en: 'Confirm' },
  'delete': { ar: 'حذف', ku: 'سڕینەوە', en: 'Delete' },
  'edit': { ar: 'تعديل', ku: 'دەستکاری', en: 'Edit' },
  'save': { ar: 'حفظ', ku: 'پاشەکەوتکردن', en: 'Save' },
  'close': { ar: 'إغلاق', ku: 'داخستن', en: 'Close' },
  'back': { ar: 'رجوع', ku: 'گەڕانەوە', en: 'Back' },
  'next': { ar: 'التالي', ku: 'دواتر', en: 'Next' },
  'previous': { ar: 'السابق', ku: 'پێشتر', en: 'Previous' },
  'yes': { ar: 'نعم', ku: 'بەڵێ', en: 'Yes' },
  'no': { ar: 'لا', ku: 'نەخێر', en: 'No' },
  
  // Music
  'music': { ar: 'الموسيقى', ku: 'مۆسیقا', en: 'Music' },
  'playMusic': { ar: 'تشغيل الموسيقى', ku: 'لێدانی مۆسیقا', en: 'Play Music' },
  'pauseMusic': { ar: 'إيقاف الموسيقى', ku: 'وەستاندنی مۆسیقا', en: 'Pause Music' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  dir: 'rtl' | 'ltr';
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('app_language');
    return (saved as Language) || 'ar';
  });

  // Wrap setLanguage to clear caches when language changes
  const setLanguage = useCallback((newLang: Language) => {
    if (newLang !== language) {
      // Clear all translation caches for fresh translations
      clearProductTranslationCache();
      clearCategoryTranslationCache();
      clearVariantTranslationCache();
    }
    setLanguageState(newLang);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('app_language', language);
    document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = language;
  }, [language]);

  const t = (key: string): string => {
    return translations[key]?.[language] || key;
  };

  const dir = language === 'en' ? 'ltr' : 'rtl';

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dir }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};