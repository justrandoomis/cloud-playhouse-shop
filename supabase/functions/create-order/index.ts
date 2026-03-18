import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface CartItemInput {
  productId: string;
  variantId?: string;
  quantity: number;
}

interface OrderInput {
  items: CartItemInput[];
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  province: string;
  notes?: string;
  couponCode?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // User client (respects RLS)
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // Admin client (bypasses RLS for reading product prices)
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Verify user
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } =
      await supabaseUser.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const body: OrderInput = await req.json();
    const { items, customerName, customerPhone, customerAddress, province, notes, couponCode } = body;

    if (!items || items.length === 0) {
      return new Response(JSON.stringify({ error: "Cart is empty" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Fetch all product prices from DB
    const productIds = [...new Set(items.map((i) => i.productId))];
    const { data: products, error: productsError } = await supabaseAdmin
      .from("products")
      .select("id, name, price, cost, image, category, variants")
      .in("id", productIds);

    if (productsError || !products) {
      return new Response(JSON.stringify({ error: "Failed to fetch products" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const productMap = new Map(products.map((p: any) => [p.id, p]));

    // 2. Fetch active promotions
    const { data: promotions } = await supabaseAdmin
      .from("promotions")
      .select("*")
      .eq("is_active", true)
      .or("starts_at.is.null,starts_at.lte.now()")
      .or("ends_at.is.null,ends_at.gt.now()");

    const activePromos = promotions || [];

    // Helper: find best promotion for a product
    const getProductPromotion = (productId: string, category: string) => {
      for (const promo of activePromos) {
        if (promo.scope_type === "all") return promo;
        if (promo.scope_type === "category" && promo.scope_values?.includes(category)) return promo;
        if (promo.scope_type === "product" && promo.scope_values?.includes(productId)) return promo;
      }
      return null;
    };

    // 3. Calculate prices server-side
    let subtotal = 0;
    let totalCost = 0;
    const itemsForDb = [];

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return new Response(
          JSON.stringify({ error: `Product not found: ${item.productId}` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      let basePrice = Number(product.price);
      let baseCost = Number(product.cost) || 0;
      let variantData: any = undefined;

      if (item.variantId && product.variants) {
        const variant = (product.variants as any[]).find((v: any) => v.id === item.variantId);
        if (variant) {
          basePrice = Number(variant.price) || basePrice;
          baseCost = Number(variant.cost) || baseCost;
          variantData = {
            id: variant.id,
            name: variant.name,
            price: Number(variant.price),
            cost: Number(variant.cost) || 0,
          };
        }
      }

      // Apply promotion
      const promotion = getProductPromotion(product.id, product.category);
      const discountedPrice = promotion
        ? Math.round(basePrice * (1 - Number(promotion.discount_percentage) / 100))
        : basePrice;

      subtotal += discountedPrice * item.quantity;
      totalCost += baseCost * item.quantity;

      itemsForDb.push({
        product: {
          id: product.id,
          name: product.name,
          price: discountedPrice,
          originalPrice: promotion ? basePrice : undefined,
          promotionName: promotion?.name,
          cost: baseCost,
          image: product.image,
        },
        quantity: item.quantity,
        selectedVariant: variantData,
      });
    }

    // 4. Validate and apply coupon server-side
    let couponDiscount = 0;
    let couponNote = "";
    if (couponCode) {
      const { data: coupon } = await supabaseAdmin
        .from("coupons")
        .select("*")
        .eq("code", couponCode.toUpperCase())
        .eq("is_active", true)
        .single();

      if (coupon) {
        const now = new Date();
        const notExpired = !coupon.expires_at || new Date(coupon.expires_at) > now;
        const hasUses = !coupon.max_uses || coupon.used_count < coupon.max_uses;
        const meetsMin = !coupon.min_order || subtotal >= Number(coupon.min_order);

        if (notExpired && hasUses && meetsMin) {
          if (coupon.type === "percentage") {
            couponDiscount = Math.round(subtotal * (Number(coupon.discount) / 100));
          } else {
            couponDiscount = Math.min(Number(coupon.discount), subtotal);
          }
          couponNote = `كوبون: ${coupon.code} (خصم ${couponDiscount.toLocaleString()} د.ع)`;

          // Increment coupon usage
          await supabaseAdmin.rpc("increment_coupon_usage", {
            coupon_code: coupon.code,
          });
        }
      }
    }

    // 5. Calculate auto discount from tiers
    let autoDiscount = 0;
    const { data: discountTiers } = await supabaseAdmin
      .from("discount_tiers")
      .select("*")
      .eq("is_active", true)
      .order("min_order_value", { ascending: true });

    if (discountTiers && discountTiers.length > 0) {
      for (const tier of discountTiers) {
        if (subtotal >= Number(tier.min_order_value)) {
          autoDiscount =
            Math.round(subtotal * (Number(tier.discount_percentage) / 100)) +
            Number(tier.discount_fixed);
        }
      }
    }

    // 6. Calculate delivery price server-side
    let deliveryPrice = 0;

    // Check province exception
    const { data: exception } = await supabaseAdmin
      .from("delivery_prices")
      .select("*")
      .eq("province", province)
      .eq("is_exception", true)
      .limit(1)
      .maybeSingle();

    if (exception) {
      deliveryPrice = Number(exception.price);
    } else {
      // Check delivery tiers
      const { data: deliveryTiers } = await supabaseAdmin
        .from("delivery_tiers")
        .select("*")
        .lte("min_order_value", subtotal)
        .order("min_order_value", { ascending: false })
        .limit(1);

      if (deliveryTiers && deliveryTiers.length > 0) {
        deliveryPrice = Number(deliveryTiers[0].delivery_price);
      } else {
        const { data: provincePrice } = await supabaseAdmin
          .from("delivery_prices")
          .select("price")
          .eq("province", province)
          .limit(1)
          .maybeSingle();
        deliveryPrice = provincePrice ? Number(provincePrice.price) : 5000;
      }
    }

    // 7. Final total
    const totalPrice = subtotal - couponDiscount - autoDiscount + deliveryPrice;

    // Build notes
    let orderNotes = notes || "";
    if (couponNote) {
      orderNotes += `${orderNotes ? " | " : ""}${couponNote}`;
    }
    if (autoDiscount > 0) {
      orderNotes += `${orderNotes ? " | " : ""}خصم تلقائي: ${autoDiscount.toLocaleString()} د.ع`;
    }

    const orderNumber = `ORD${Date.now()}`;

    // 8. Insert order using user client (respects RLS)
    const { data: order, error: orderError } = await supabaseUser
      .from("orders")
      .insert({
        order_number: orderNumber,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_address: customerAddress,
        province: province,
        delivery_price: deliveryPrice,
        notes: orderNotes || null,
        status: "pending",
        total_price: totalPrice,
        total_cost: totalCost,
        items: itemsForDb,
        user_id: userId,
      })
      .select("id")
      .single();

    if (orderError) {
      console.error("Order insert error:", orderError);
      return new Response(
        JSON.stringify({ error: "Failed to create order", details: orderError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 9. Deduct stock
    for (const item of items) {
      await supabaseAdmin.rpc("deduct_stock", {
        p_product_id: item.productId,
        p_quantity: item.quantity,
        p_variant_id: item.variantId || null,
      });
    }

    // 10. Send Telegram notification (fire-and-forget)
    try {
      const telegramItems = itemsForDb.map((i: any) => ({
        name: i.product.name + (i.selectedVariant ? ` (${i.selectedVariant.name})` : ""),
        quantity: i.quantity,
        price: i.product.price * i.quantity,
      }));

      await fetch(`${supabaseUrl}/functions/v1/telegram-notify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        body: JSON.stringify({
          orderId: orderNumber,
          customerName,
          customerPhone,
          customerAddress,
          province,
          totalPrice,
          couponDiscount: couponDiscount > 0 ? couponDiscount : undefined,
          itemsCount: items.reduce((s, i) => s + i.quantity, 0),
          items: telegramItems,
        }),
      });
    } catch (e) {
      console.error("Telegram notify error:", e);
    }

    return new Response(
      JSON.stringify({
        success: true,
        orderNumber,
        orderId: order?.id,
        totalPrice,
        deliveryPrice,
        couponDiscount,
        autoDiscount,
        subtotal,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Create order error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
