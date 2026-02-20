/// <reference types="https://esm.sh/@supabase/functions-js/src/edge-runtime.d.ts" />

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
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
  'دخول': 'چوونەژوورەوە',
  'تسجيل الخروج': 'دەرچوون',
  'خروج': 'دەرچوون',
  'إنشاء حساب': 'هەژمار دروستبکە',
  'حساب جديد': 'هەژماری نوێ',
  'حسابي': 'هەژمارەکەم',
  'الملف الشخصي': 'پڕۆفایل',
  'كلمة المرور': 'وشەی نهێنی',
  'كلمة السر': 'وشەی نهێنی',
  'تغيير كلمة المرور': 'گۆڕینی وشەی نهێنی',
  'نسيت كلمة المرور': 'وشەی نهێنیم لەبیرچووە',
  'تأكيد كلمة المرور': 'دووبارەکردنەوەی وشەی نهێنی',
  'جاري تسجيل الدخول': 'چاوەڕوانبە...',
  'جاري تسجيل الدخول...': 'چاوەڕوانبە...',
  'جاري إنشاء الحساب': 'چاوەڕوانبە...',
  'جاري إنشاء الحساب...': 'چاوەڕوانبە...',
  'مرحباً بك في متجرنا': 'بەخێربێیت بۆ فرۆشگاکەمان',
  'سحابة الألعاب': 'هەوری یاریەکان',
  'الاسم الكامل': 'ناوی تەواو',
  'أدخل اسمك الكامل': 'ناوی تەواوت بنووسە',
  'رقم الهاتف': 'ژمارەی مۆبایل',
  'أعد إدخال رقم الهاتف': 'ژمارەی مۆبایل دووبارە بنووسە',
  'تأكيد رقم الهاتف': 'دووبارەکردنی ژمارەی مۆبایل',
  'رقم الهاتف يجب أن يكون 9 أرقام على الأقل': 'ژمارەی مۆبایل دەبێت ٩ ژمارە بێت',
  'رقم الهاتف طويل جداً': 'ژمارەی مۆبایل زۆر درێژە',
  'رقم الهاتف غير صالح - يجب أن يبدأ بـ 964 أو 07 أو 7': 'ژمارەی مۆبایل هەڵەیە',
  'كلمة المرور يجب أن تكون 6 أحرف على الأقل': 'وشەی نهێنی دەبێت ٦ پیت بێت',
  '6 أحرف على الأقل': 'لانیکەم ٦ پیت',
  'الاسم مطلوب': 'ناو پێویستە',
  'رقم الهاتف غير متطابق': 'ژمارەی مۆبایل یەک ناگرێتەوە',
  'خطأ في تسجيل الدخول': 'هەڵە لە چوونەژوورەوە',
  'رقم الهاتف أو كلمة المرور غير صحيحة': 'ژمارەی مۆبایل یان وشەی نهێنی هەڵەیە',
  'تم تسجيل الدخول بنجاح!': 'بە سەرکەوتوویی چوویتەژوورەوە!',
  'تم تسجيل الدخول بنجاح': 'بە سەرکەوتوویی چوویتەژوورەوە',
  'خطأ في إنشاء الحساب': 'هەڵە لە دروستکردنی هەژمار',
  'هذا الرقم مسجل بالفعل': 'ئەم ژمارەیە پێشتر تۆمارکراوە',
  'تم إنشاء الحساب بنجاح!': 'هەژمار بە سەرکەوتوویی دروستکرا!',
  'تم إنشاء الحساب بنجاح': 'هەژمار بە سەرکەوتوویی دروستکرا',
  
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
    // Validate authentication
    const authHeader = req.headers.get('authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    )

    const token = authHeader.replace('Bearer ', '')
    const { data: claimsData, error: authError } = await supabase.auth.getClaims(token)
    if (authError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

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

    const maxRetries = 3;
    let lastError = '';
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      if (attempt > 0) {
        // Exponential backoff: 1s, 2s, 4s
        const delayMs = Math.pow(2, attempt) * 1000;
        console.log(`Rate limited, retrying in ${delayMs}ms (attempt ${attempt + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }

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

      if (response.status === 429) {
        lastError = await response.text();
        console.warn('Rate limited, will retry...');
        continue;
      }

      if (!response.ok) {
        const error = await response.text()
        console.error('Translation API error:', error)
        return new Response(
          JSON.stringify({ error: 'Translation failed', details: error }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Success - process response
      const data = await response.json()
      console.log('API response data:', JSON.stringify(data))
      
      let translatedText = data.choices?.[0]?.message?.content?.trim() || text
      translatedText = translatedText.replace(/^["']|["']$/g, '').trim()
      console.log('Translated text:', translatedText)

      return new Response(
        JSON.stringify({ translatedText }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // All retries exhausted - return original text as fallback instead of error
    console.warn('All retries exhausted, returning original text as fallback');
    return new Response(
      JSON.stringify({ translatedText: text }),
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
