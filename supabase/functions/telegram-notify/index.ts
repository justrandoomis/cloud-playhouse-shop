import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OrderNotification {
  type?: 'order' | 'support_message' | 'special_order' | 'admin_reply';
  orderId?: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  province?: string;
  totalPrice?: number;
  itemsCount?: number;
  items?: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  userName?: string;
  userPhone?: string;
  message?: string;
  imageUrl?: string;
  orderNumber?: string;
  description?: string;
  referenceLink?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate authentication - accept both user JWT and service_role
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Check if it's a service_role call (from other edge functions)
    const token = authHeader.replace('Bearer ', '');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const isServiceRole = token === serviceRoleKey;

    if (!isServiceRole) {
      const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
      if (authError || !user) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      console.log('Received notification request from user:', user.id);
    } else {
      console.log('Received notification request from service_role');
    }

    const botToken = Deno.env.get('TELEGRAM_BOT_TOKEN');
    const chatId = Deno.env.get('TELEGRAM_CHAT_ID');

    if (!botToken || !chatId) {
      console.error('Missing Telegram credentials');
      return new Response(
        JSON.stringify({ error: 'Telegram credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data: OrderNotification = await req.json();
    console.log('Received notification request from user:', user.id);

    let message = '';

    if (data.type === 'support_message') {
      message = `
🔔 *رسالة دعم جديدة*

👤 *الاسم:* ${data.userName || 'غير محدد'}
📞 *الهاتف:* ${data.userPhone || 'غير محدد'}

💬 *الرسالة:*
${data.message}
${data.imageUrl ? `\n🖼️ *صورة مرفقة:* ${data.imageUrl}` : ''}

⏰ *الوقت:* ${new Date().toLocaleString('ar-IQ')}
      `.trim();
    } else if (data.type === 'admin_reply') {
      message = `
📤 *رد من الإدارة*

👤 *إلى:* ${data.userName || 'غير محدد'}
📞 *الهاتف:* ${data.userPhone || 'غير محدد'}

💬 *الرد:*
${data.message}
${data.imageUrl ? `\n🖼️ *صورة مرفقة:* ${data.imageUrl}` : ''}

⏰ *الوقت:* ${new Date().toLocaleString('ar-IQ')}
      `.trim();
    } else if (data.type === 'special_order') {
      message = `
📋 *طلب خاص جديد*

📌 *رقم الطلب:* \`${data.orderNumber}\`

👤 *معلومات العميل:*
• الاسم: ${data.customerName}
• الهاتف: ${data.customerPhone}

📝 *الوصف:*
${data.description || 'لا يوجد وصف'}

🔗 *رابط المنتج:* ${data.referenceLink || 'لا يوجد'}

⏰ *الوقت:* ${new Date().toLocaleString('ar-IQ')}
      `.trim();
    } else {
      const itemsList = data.items
        ?.map((item, i) => `  ${i + 1}. ${item.name} × ${item.quantity} = ${item.price.toLocaleString()} د.ع`)
        .join('\n') || '';

      message = `
🛒 *طلب جديد!*

📋 *رقم الطلب:* \`${data.orderId}\`

👤 *معلومات العميل:*
• الاسم: ${data.customerName}
• الهاتف: ${data.customerPhone}
• المحافظة: ${data.province}
• العنوان: ${data.customerAddress}

📦 *المنتجات (${data.itemsCount}):*
${itemsList}

💰 *المجموع:* ${data.totalPrice?.toLocaleString()} د.ع
      `.trim();
    }

    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
    const telegramResponse = await fetch(telegramUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'Markdown',
      }),
    });

    const telegramResult = await telegramResponse.json();
    console.log('Telegram API response:', telegramResult);

    if (!telegramResult.ok) {
      console.error('Telegram API error:', telegramResult);
      return new Response(
        JSON.stringify({ error: 'Failed to send Telegram notification' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, message_id: telegramResult.result.message_id }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in telegram-notify function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
};

serve(handler);
