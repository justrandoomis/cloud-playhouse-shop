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
  'دمى': 'بووکەکان',
  'ملابس': 'جلوبەرگەکان',
  'إكسسوارات': 'ئەکسسواریەکان',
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
  
  // Colors
  'أحمر': 'سور',
  'أزرق': 'شین',
  'أخضر': 'سەوز',
  'أصفر': 'زەرد',
  'أسود': 'ڕەش',
  'أبيض': 'سپی',
  'وردي': 'پەمەیی',
  'بنفسجي': 'مۆر',
  'برتقالي': 'پرتەقاڵی',
  'بني': 'قاوەیی',
  'رمادي': 'خۆڵەمێشی',
  
  // Sizes
  'صغير': 'بچووک',
  'متوسط': 'ناوەند',
  'كبير': 'گەورە',
  'كبير جداً': 'زۆر گەورە',
  
  // Common words
  'جديد': 'نوێ',
  'مميز': 'تایبەت',
  'عرض خاص': 'ئۆفەری تایبەت',
  'تخفيض': 'داشکاندن',
  'متوفر': 'بەردەستە',
  'غير متوفر': 'بەردەست نییە',
  'الأكثر مبيعاً': 'زۆرترین فرۆشراو',
  'منتج': 'بەرهەم',
  'السعر': 'نرخ',
  'الوصف': 'وەسف',
  'اللون': 'ڕەنگ',
  'الحجم': 'قەبارە',
  'المقاس': 'قەبارە',
  'الكمية': 'بڕ',
  'أضف للسلة': 'زیادبکە بۆ سەبەتە',
  'اشتري الآن': 'ئێستا بیکڕە',
  'تفاصيل': 'وردەکاری',
  'مواصفات': 'تایبەتمەندیەکان',
  
  // UI elements  
  'البحث': 'گەڕان',
  'تسجيل الدخول': 'چوونەژوورەوە',
  'تسجيل الخروج': 'چوونەدەرەوە',
  'حسابي': 'هەژمارەکەم',
  'السلة': 'سەبەتە',
  'المفضلة': 'دڵخوازەکان',
  'الطلبات': 'داواکاریەکان',
  'العناوين': 'ناونیشانەکان',
  'الإشعارات': 'ئاگاداریەکان',
  'الإعدادات': 'ڕێکخستنەکان',
  'المساعدة': 'یارمەتی',
  'اتصل بنا': 'پەیوەندیمان پێوە بکە',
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
