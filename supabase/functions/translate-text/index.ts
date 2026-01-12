/// <reference types="https://esm.sh/@supabase/functions-js/src/edge-runtime.d.ts" />

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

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

    // Better prompt for Kurdish Sorani translation
    const systemPrompt = targetLang === 'Kurdish Sorani' 
      ? `You are a professional translator specializing in Kurdish Sorani (کوردی سۆرانی). 
Translate the following Arabic text to Kurdish Sorani using the standard Sorani script.
Important rules:
- Use proper Kurdish Sorani vocabulary and grammar
- Use the correct Kurdish letters: ە, ۆ, ڕ, ڵ, ڤ, چ, پ, ژ, گ, ک
- Keep the translation natural and commonly used in Iraqi Kurdistan
- Only provide the translation, no explanations or additional text.`
      : `You are a professional translator. Translate the following text to ${targetLang}. Only provide the translation, no explanations or additional text.`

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
            content: text
          }
        ],
        max_tokens: 500,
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
    
    const translatedText = data.choices?.[0]?.message?.content?.trim() || text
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
