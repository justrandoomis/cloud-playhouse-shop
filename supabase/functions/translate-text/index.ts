/// <reference types="https://esm.sh/@supabase/functions-js/src/edge-runtime.d.ts" />

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Kurdish Sorani dictionary for common words (Arabic to Kurdish)
const kurdishDictionary: Record<string, string> = {
  // Categories
  'جميع المنتجات': 'هەموو بەرهەمەکان',
  'جميع الأقسام': 'هەموو بەشەکان',
  'ألعاب': 'یاریەکان',
  'لعب': 'یاریەکان',
  'دمى': 'بووکەکان',
  'ملابس': 'جلوبەرگەکان',
  'إكسسوارات': 'ئەکسسواریەکان',
  'اكسسوارات': 'ئەکسسواریەکان',
  'حقائب': 'جانتاکان',
  'أحذية': 'پێڵاوەکان',
  'هدايا': 'دیاریەکان',
  'ميداليات': 'مێدالیاکان',
  'بلشيز': 'پڵشیەکان',
  'فيكرات': 'فیگەرەکان',
  'مجوهرات': 'خشڵەکان',
  'ساعات': 'کاتژمێرەکان',
  'نظارات': 'چاویلکەکان',
  'عطور': 'بۆنەکان',
  'مستلزمات': 'پێویستیەکان',
  'أدوات': 'ئامێرەکان',
  'كتب': 'کتێبەکان',
  'قرطاسية': 'قرتاسیەکان',
  'أطفال': 'منداڵان',
  'بنات': 'کچان',
  'أولاد': 'کوڕان',
  'رجال': 'پیاوان',
  'نساء': 'ژنان',
  'الكترونيات': 'ئەلیکترۆنیات',
  'منزل': 'ماڵ',
  'مطبخ': 'چێشتخانە',
  'ديكور': 'دیکۆر',
  'رياضة': 'وەرزش',
  'صحة': 'تەندروستی',
  'جمال': 'جوانی',
  'عناية': 'چاودێری',
  
  // Common product words
  'دمية': 'بووکە',
  'لعبة': 'یاری',
  'حقيبة': 'جانتا',
  'ملابس أطفال': 'جلی منداڵان',
  'فستان': 'فستان',
  'قميص': 'کراس',
  'بنطلون': 'پانتۆڵ',
  'تيشيرت': 'تیشێرت',
  'جاكيت': 'چاکێت',
  'معطف': 'پاڵتۆ',
  'تنورة': 'تەنوورە',
  'بيجاما': 'پیجامە',
  'شورت': 'شۆرت',
  'جينز': 'جینز',
  'بلوزة': 'بلووز',
  'سترة': 'سویتەر',
  'كنزة': 'کەنزە',
  'قبعة': 'کڵاو',
  'وشاح': 'شال',
  'قفازات': 'دەسکێشەکان',
  'جوارب': 'گۆرەوی',
  'حذاء': 'پێڵاو',
  'صندل': 'سەنداڵ',
  'نعال': 'نەعل',
  
  // Colors
  'أحمر': 'سور',
  'أزرق': 'شین',
  'أخضر': 'سەوز',
  'أصفر': 'زەرد',
  'أسود': 'ڕەش',
  'أبيض': 'سپی',
  'وردي': 'پەمەیی',
  'زهري': 'پەمەیی',
  'بنفسجي': 'مۆر',
  'برتقالي': 'پرتەقاڵی',
  'بني': 'قاوەیی',
  'رمادي': 'خۆڵەمێشی',
  'ذهبي': 'زێڕین',
  'فضي': 'زیوین',
  'بيج': 'بێژ',
  'نيلي': 'نیلی',
  'فيروزي': 'شینی ڕووناک',
  'كحلي': 'شینی تۆخ',
  
  // Sizes
  'صغير': 'بچووک',
  'متوسط': 'ناوەند',
  'كبير': 'گەورە',
  'كبير جداً': 'زۆر گەورە',
  'XS': 'زۆر بچووک',
  'S': 'بچووک',
  'M': 'ناوەند',
  'L': 'گەورە',
  'XL': 'زۆر گەورە',
  'XXL': 'گەورەترین',
  
  // Product descriptions
  'جديد': 'نوێ',
  'مميز': 'تایبەت',
  'عرض خاص': 'ئۆفەری تایبەت',
  'تخفيض': 'داشکاندن',
  'خصم': 'داشکاندن',
  'متوفر': 'بەردەستە',
  'غير متوفر': 'بەردەست نییە',
  'نفذ': 'نەما',
  'نفذت الكمية': 'بڕەکە نەما',
  'الأكثر مبيعاً': 'زۆرترین فرۆشراو',
  'منتج': 'بەرهەم',
  'السعر': 'نرخ',
  'الوصف': 'وەسف',
  'اللون': 'ڕەنگ',
  'الألوان': 'ڕەنگەکان',
  'الحجم': 'قەبارە',
  'المقاس': 'قەبارە',
  'الكمية': 'بڕ',
  'أضف للسلة': 'زیادبکە بۆ سەبەتە',
  'اشتري الآن': 'ئێستا بیکڕە',
  'تفاصيل': 'وردەکاری',
  'مواصفات': 'تایبەتمەندیەکان',
  'وصف المنتج': 'وەسفی بەرهەم',
  'قطعة': 'دانە',
  'قطع': 'دانە',
  'متبقي': 'ماوە',
  'فقط': 'تەنها',
  'الخيارات': 'هەڵبژاردنەکان',
  'اختر': 'هەڵبژێرە',
  'اختر اللون': 'ڕەنگ هەڵبژێرە',
  'اختر المقاس': 'قەبارە هەڵبژێرە',
  'اختر الخيار': 'هەڵبژاردەیەک هەڵبژێرە',
  
  // Cart & Orders
  'السلة': 'سەبەتە',
  'سلة التسوق': 'سەبەتەی کڕین',
  'أضف إلى السلة': 'زیادکردن بۆ سەبەتە',
  'في السلة': 'لە سەبەتە',
  'فارغة': 'بەتاڵ',
  'السلة فارغة': 'سەبەتە بەتاڵە',
  'إتمام الطلب': 'تەواوکردنی داواکاری',
  'تأكيد الطلب': 'دڵنیاکردنەوەی داواکاری',
  'إرسال الطلب': 'ناردنی داواکاری',
  'المجموع': 'کۆ',
  'المجموع الفرعي': 'کۆی لاوەکی',
  'الإجمالي': 'کۆی گشتی',
  'رسوم التوصيل': 'کرێی گەیاندن',
  'التوصيل': 'گەیاندن',
  'مجاني': 'بەخۆڕایی',
  'توصيل مجاني': 'گەیاندنی بەخۆڕایی',
  'طلب': 'داواکاری',
  'طلبات': 'داواکاریەکان',
  'طلباتي': 'داواکاریەکانم',
  'رقم الطلب': 'ژمارەی داواکاری',
  'حالة الطلب': 'بارودۆخی داواکاری',
  'قيد الانتظار': 'چاوەڕوانی',
  'قيد المعالجة': 'لە ڕێکخستندایە',
  'تم الشحن': 'نێردرا',
  'تم التوصيل': 'گەیەندرا',
  'ملغي': 'هەڵوەشاوەتەوە',
  'مرتجع': 'گەڕێندراوەتەوە',
  'ملاحظات': 'تێبینیەکان',
  'ملاحظة': 'تێبینی',
  
  // Customer & Address
  'الاسم': 'ناو',
  'الاسم الكامل': 'ناوی تەواو',
  'رقم الهاتف': 'ژمارەی تەلەفۆن',
  'الهاتف': 'تەلەفۆن',
  'البريد الإلكتروني': 'ئیمەیڵ',
  'العنوان': 'ناونیشان',
  'عنوان التوصيل': 'ناونیشانی گەیاندن',
  'عناوين التوصيل': 'ناونیشانەکانی گەیاندن',
  'المحافظة': 'پارێزگا',
  'المدينة': 'شار',
  'الحي': 'گەڕەک',
  'الشارع': 'شەقام',
  'أقرب نقطة دالة': 'نزیکترین شوێنی دیار',
  'العنوان التفصيلي': 'ناونیشانی ورد',
  'افتراضي': 'بنەڕەتی',
  'تعيين كافتراضي': 'وەک بنەڕەتی دابنێ',
  'إضافة عنوان': 'زیادکردنی ناونیشان',
  'تعديل العنوان': 'دەستکاری ناونیشان',
  'حذف العنوان': 'سڕینەوەی ناونیشان',
  
  // User & Auth
  'تسجيل الدخول': 'چوونەژوورەوە',
  'تسجيل الخروج': 'چوونەدەرەوە',
  'إنشاء حساب': 'دروستکردنی هەژمار',
  'حساب جديد': 'هەژماری نوێ',
  'حسابي': 'هەژمارەکەم',
  'الملف الشخصي': 'پڕۆفایل',
  'كلمة المرور': 'وشەی نهێنی',
  'تغيير كلمة المرور': 'گۆڕینی وشەی نهێنی',
  'نسيت كلمة المرور': 'وشەی نهێنیم بیرچووەتەوە',
  'تأكيد كلمة المرور': 'دڵنیاکردنەوەی وشەی نهێنی',
  
  // UI Elements
  'البحث': 'گەڕان',
  'بحث': 'گەڕان',
  'المفضلة': 'دڵخوازەکان',
  'العناوين': 'ناونیشانەکان',
  'الإشعارات': 'ئاگاداریەکان',
  'الإعدادات': 'ڕێکخستنەکان',
  'المساعدة': 'یارمەتی',
  'الدعم': 'یارمەتی',
  'اتصل بنا': 'پەیوەندیمان پێوە بکە',
  'لوحة التحكم': 'پانێڵی کۆنترۆڵ',
  
  // Actions
  'حفظ': 'پاشەکەوتکردن',
  'حفظ التغييرات': 'پاشەکەوتکردنی گۆڕانکاریەکان',
  'إلغاء': 'پاشگەزبوونەوە',
  'تأكيد': 'دڵنیاکردنەوە',
  'حذف': 'سڕینەوە',
  'تعديل': 'دەستکاری',
  'إضافة': 'زیادکردن',
  'إغلاق': 'داخستن',
  'رجوع': 'گەڕانەوە',
  'التالي': 'دواتر',
  'السابق': 'پێشتر',
  'نعم': 'بەڵێ',
  'لا': 'نەخێر',
  'موافق': 'باشە',
  'عرض المزيد': 'زیاتر ببینە',
  'عرض أقل': 'کەمتر ببینە',
  'تصفح المنتجات': 'بەرهەمەکان ببینە',
  'العودة للرئيسية': 'گەڕانەوە بۆ سەرەکی',
  'العودة للتسوق': 'گەڕانەوە بۆ کڕین',
  'متابعة التسوق': 'بەردەوامبوون لە کڕین',
  
  // Messages
  'تم بنجاح': 'سەرکەوتوو بوو',
  'خطأ': 'هەڵە',
  'تحذير': 'ئاگاداری',
  'تنبيه': 'ئاگاداری',
  'جاري التحميل': 'بارکردن',
  'يرجى الانتظار': 'تکایە چاوەڕوان بە',
  'تم الإضافة': 'زیادکرا',
  'تمت الإضافة للسلة': 'زیادکرا بۆ سەبەتە',
  'تم الحذف': 'سڕایەوە',
  'تم التحديث': 'نوێکرایەوە',
  'مرحباً': 'سڵاو',
  'مرحباً بك': 'بەخێربێیت',
  'شكراً': 'سوپاس',
  'شكراً لك': 'سوپاس بۆ تۆ',
  
  // Support
  'دعم': 'یارمەتی',
  'رسالة': 'پەیام',
  'إرسال': 'ناردن',
  'إرسال رسالة': 'ناردنی پەیام',
  'اكتب رسالتك': 'پەیامەکەت بنووسە',
  'نحن هنا لمساعدتك': 'ئێمە لێرەین بۆ یارمەتیدانت',
  'كيف يمكننا مساعدتك': 'چۆن دەتوانین یارمەتیت بدەین',
  
  // Music
  'تشغيل': 'لێدان',
  'إيقاف': 'وەستان',
  'تشغيل الموسيقى': 'لێدانی مۆسیقا',
  'إيقاف الموسيقى': 'وەستاندنی مۆسیقا',
  
  // Iraqi Provinces (for addresses)
  'بغداد': 'بەغدا',
  'البصرة': 'بەسرە',
  'نينوى': 'نەینەوا',
  'أربيل': 'هەولێر',
  'السليمانية': 'سلێمانی',
  'دهوك': 'دهۆک',
  'كركوك': 'کەرکووک',
  'النجف': 'نەجەف',
  'كربلاء': 'کەربەلا',
  'الأنبار': 'ئەنبار',
  'ديالى': 'دیالە',
  'واسط': 'واسیت',
  'ميسان': 'مەیسان',
  'ذي قار': 'زیقار',
  'المثنى': 'موسەننا',
  'القادسية': 'قادسیە',
  'بابل': 'بابل',
  'صلاح الدين': 'سەلاحەددین',
};

Deno.serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { text, targetLanguage } = await req.json()
    console.log('Translation request:', { text, targetLanguage })

    if (!text || !targetLanguage) {
      console.log('Missing parameters')
      return new Response(
        JSON.stringify({ error: 'Missing text or targetLanguage' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // For Kurdish, first check dictionary
    if (targetLanguage === 'ku') {
      const trimmedText = text.trim();
      if (kurdishDictionary[trimmedText]) {
        console.log('Found in dictionary:', kurdishDictionary[trimmedText]);
        return new Response(
          JSON.stringify({ translatedText: kurdishDictionary[trimmedText] }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY')
    
    if (!LOVABLE_API_KEY) {
      console.log('API key not configured')
      return new Response(
        JSON.stringify({ error: 'API key not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const languageMap: Record<string, string> = {
      'ku': 'Kurdish Sorani',
      'Kurdish': 'Kurdish Sorani',
      'en': 'English',
      'ar': 'Arabic'
    }

    const targetLang = languageMap[targetLanguage] || targetLanguage
    console.log('Translating to:', targetLang)

    // Enhanced prompt for Kurdish Sorani translation
    const systemPrompt = targetLang === 'Kurdish Sorani' 
      ? `You are a native Kurdish Sorani speaker from Sulaymaniyah, Iraq. Translate Arabic text to natural Kurdish Sorani.

Rules:
1. Use everyday Kurdish Sorani words commonly used in Iraqi Kurdistan
2. Use correct Sorani letters: ە (e), ۆ (o), ڕ (rr), ڵ (ll), ڤ (v), چ (ch), پ (p), ژ (zh), گ (g), ک (k)
3. Don't transliterate Arabic - use actual Kurdish words
4. Keep it short and natural - how a native would say it
5. ONLY output the translation, nothing else

Examples:
- "ألعاب" → "یاریەکان" (not گەمەکان)
- "حقائب" → "جانتاکان" (not حقیبەکان)
- "دمى" → "بووکەکان" (not عروسکەکان)
- "ميداليات" → "مێدالیاکان"
- "ملابس" → "جلوبەرگەکان"`
      : `Translate to ${targetLang}. Only output the translation.`

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: `Translate: "${text}"`
          }
        ],
        max_tokens: 200,
      }),
    })

    console.log('API response status:', response.status)

    if (!response.ok) {
      const error = await response.text()
      console.error('Translation API error:', error)
      return new Response(
        JSON.stringify({ error: 'Translation failed', details: error }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const data = await response.json()
    console.log('API response data:', JSON.stringify(data))
    
    let translatedText = data.choices?.[0]?.message?.content?.trim() || text
    
    // Clean up any quotes or extra formatting
    translatedText = translatedText.replace(/^["']|["']$/g, '').trim()
    
    console.log('Translated text:', translatedText)

    return new Response(
      JSON.stringify({ translatedText }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Translation error:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
