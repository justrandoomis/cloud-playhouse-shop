import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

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
  // For support messages
  userName?: string;
  userPhone?: string;
  message?: string;
  imageUrl?: string;
  // For special orders
  orderNumber?: string;
  description?: string;
  referenceLink?: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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
    console.log('Received notification request:', data);

    let message = '';

    if (data.type === 'support_message') {
      // Support message notification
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
      // Admin reply notification (optional - for logging)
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
      // Special order notification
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
      // Order notification (default)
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

    // Send to Telegram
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
        JSON.stringify({ error: 'Failed to send Telegram notification', details: telegramResult }),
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
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
};

serve(handler);
