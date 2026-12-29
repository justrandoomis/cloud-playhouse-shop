const labels: Record<string, { en: string; ku: string }> = {
  'بلشيز': { en: 'Plush toys', ku: 'بووکەڵەی نەرم' },
  'ملابس': { en: 'Clothing', ku: 'جلوبەرگ' },
  'فيكرات': { en: 'Figures', ku: 'فیگەرەکان' },
  'ميداليات': { en: 'Keychains', ku: 'کلیلەوان' },
  'حقائب': { en: 'Bags', ku: 'جانتا' },
  'ماوس باد': { en: 'Mouse pads', ku: 'ماوس پاد' },
  'اوربيز': { en: 'Orbeez', ku: 'ئۆربیز' },
  'ماينكرافت': { en: 'Minecraft', ku: 'ماینکرافت' },
  'اخرى': { en: 'Other', ku: 'هی تر' },
};

export function categoryLabel(value: string, language: 'ar' | 'en' | 'ku') {
  const name = value.trim();
  return language === 'ar' ? name : labels[name]?.[language] ?? name;
}
