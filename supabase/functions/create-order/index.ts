import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { orderTotals, priceCart, validOrderLine, type OrderLine } from "../_shared/checkout.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function checkoutError(error: string, status = 400) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

interface OrderInput {
  items: OrderLine[];
  expectedTotal?: number;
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
    const { data: { user: authUser }, error: userError } =
      await supabaseUser.auth.getUser();
    if (userError || !authUser) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = authUser.id;

    const body: OrderInput = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.items) || !body.items.length || !body.items.every(validOrderLine)) {
      return checkoutError("Invalid cart");
    }
    const { items, customerName, customerPhone, customerAddress, province, notes, couponCode, expectedTotal } = body;
    if (![customerName, customerPhone, customerAddress, province].every(value =>
      typeof value === "string" && value.trim()
    ) || (couponCode != null && typeof couponCode !== "string") ||
      (notes != null && typeof notes !== "string")) {
      return checkoutError("Invalid order information");
    }

    // 1. Fetch all product prices from DB
    const productIds = [...new Set(items.map((i) => i.productId))];
    const { data: products, error: productsError } = await supabaseAdmin
      .from("products")
      .select("id, name, price, cost, image, category, stock, variants")
      .eq("is_hidden", false)
      .in("id", productIds);

    if (productsError || !products) {
      return new Response(JSON.stringify({ error: "Failed to fetch products" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const productMap = new Map(products.map(p => [p.id, p]));

    // 2. Fetch active promotions
    const { data: promotions, error: promotionError } = await supabaseAdmin
      .from("promotions")
      .select("*")
      .eq("is_active", true)
      .or("starts_at.is.null,starts_at.lte.now()")
      .or("ends_at.is.null,ends_at.gt.now()")
      .order("created_at", { ascending: false });

    if (promotionError) throw promotionError;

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

    // 2.5 Fetch bundles referenced in cart
    const bundleIds = [...new Set(items.map((i) => i.bundleId).filter(Boolean))] as string[];
    const bundleMap = new Map<string, { title: string; bundlePrice: number; productIds: string[] }>();
    if (bundleIds.length > 0) {
      const { data: bundleRows, error: bundleError } = await supabaseAdmin
        .from("bundles")
        .select("id, title, bundle_price, product_ids, is_active")
        .in("id", bundleIds);
      if (bundleError) throw bundleError;
      for (const bundle of bundleRows ?? []) {
        if (bundle.is_active) bundleMap.set(bundle.id, {
          title: bundle.title,
          productIds: bundle.product_ids,
          bundlePrice: Number(bundle.bundle_price),
        });
      }
    }

    // 3. Price the entire order from database records, including repeated
    // products across single items and separate instances of a bundle.
    const lines = [];
    let totalCost = 0;
    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) return checkoutError("Product unavailable", 409);
      const variant = item.variantId && Array.isArray(product.variants)
        ? product.variants.find(v => v.id === item.variantId)
        : undefined;
      if (item.variantId && !variant) return checkoutError("Variant unavailable", 409);
      const promotion = getProductPromotion(product.id, product.category);
      const price = Number(variant?.price ?? product.price);
      const cost = Number(variant?.cost ?? product.cost ?? 0);
      const stock = Number(variant ? variant.stock : product.stock);
      if (!Number.isFinite(price) || price < 0 || !Number.isFinite(stock)) {
        return checkoutError("Product unavailable", 409);
      }
      lines.push({ ...item, product, variant, price, stock, cost, promotion: Number(promotion?.discount_percentage ?? 0) });
      totalCost += cost * item.quantity;
    }
    const { prices, subtotal, remainingStock, intact } = priceCart(lines, bundleMap);
    if (remainingStock.some(stock => stock < 0)) return checkoutError("Stock changed", 409);
    if (lines.some(line => line.bundleInstanceId && !intact.has(line.bundleInstanceId))) {
      return checkoutError("Bundle changed", 409);
    }
    const itemsForDb = lines.map((line, i) => ({
      product: {
        id: line.product.id,
        name: line.product.name,
        price: prices[i],
        originalPrice: line.bundleId || line.promotion ? line.price : undefined,
        bundleId: line.bundleId,
        bundleTitle: line.bundleId ? bundleMap.get(line.bundleId)?.title : undefined,
        cost: line.cost,
        image: line.product.image,
      },
      quantity: line.quantity,
      selectedVariant: line.variant
        ? { id: line.variant.id, name: line.variant.name, price: prices[i], cost: line.cost }
        : undefined,
    }));

    // 4. Validate and apply coupon server-side
    let couponDiscount = 0;
    let appliedCode = "";
    let couponTerms: { id: string; code: string; type: string; discount: number } | null = null;
    if (couponCode) {
      const { data: coupon } = await supabaseAdmin
        .from("coupons")
        .select("*")
        .eq("code", couponCode.trim().toUpperCase())
        .eq("is_active", true)
        .single();

      if (coupon) {
        const now = new Date();
        const notExpired = !coupon.expires_at || new Date(coupon.expires_at) > now;
        const hasUses = coupon.max_uses == null || coupon.used_count < coupon.max_uses;
        const meetsMin = !coupon.min_order || subtotal >= Number(coupon.min_order);

        if (notExpired && hasUses && meetsMin) {
          if (coupon.type === "percentage") {
            couponDiscount = Math.round(subtotal * (Number(coupon.discount) / 100));
          } else {
            couponDiscount = Math.min(Number(coupon.discount), subtotal);
          }
          appliedCode = coupon.code;
          couponTerms = { id: coupon.id, code: coupon.code, type: coupon.type, discount: Number(coupon.discount) };
        }
      }
      if (!appliedCode) return checkoutError("Coupon changed", 409);
    }

    // 5. Calculate auto discount from tiers
    let autoDiscount = 0;
    const { data: discountTiers, error: discountError } = await supabaseAdmin
      .from("discount_tiers")
      .select("*")
      .eq("is_active", true)
      .order("min_order_value", { ascending: true });

    if (discountError) throw discountError;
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
    const { data: exception, error: exceptionError } = await supabaseAdmin
      .from("delivery_prices")
      .select("*")
      .eq("province", province)
      .eq("is_exception", true)
      .limit(1)
      .maybeSingle();

    if (exceptionError) throw exceptionError;
    if (exception) {
      deliveryPrice = Number(exception.price);
    } else {
      // Check delivery tiers
      const { data: deliveryTiers, error: tierError } = await supabaseAdmin
        .from("delivery_tiers")
        .select("*")
        .lte("min_order_value", subtotal)
        .order("min_order_value", { ascending: false })
        .limit(1);

      if (tierError) throw tierError;
      if (deliveryTiers && deliveryTiers.length > 0) {
        deliveryPrice = Number(deliveryTiers[0].delivery_price);
      } else {
        const { data: provincePrice, error: priceError } = await supabaseAdmin
          .from("delivery_prices")
          .select("price")
          .eq("province", province)
          .limit(1)
          .maybeSingle();
        if (priceError) throw priceError;
        deliveryPrice = provincePrice ? Number(provincePrice.price) : 5000;
      }
    }

    // 7. Final total
    const totals = orderTotals(subtotal, couponDiscount, autoDiscount, deliveryPrice);
    const totalPrice = totals.total;
    couponDiscount = totals.couponDiscount;
    autoDiscount = totals.autoDiscount;
    if (!Number.isFinite(totalPrice) || totalPrice < 0 ||
        (expectedTotal !== undefined && totalPrice !== expectedTotal)) {
      return checkoutError("Order total changed", 409);
    }

    // Build notes
    let orderNotes = notes || "";
    if (appliedCode) {
      const couponNote = `كوبون: ${appliedCode} (خصم ${couponDiscount.toLocaleString()} د.ع)`;
      orderNotes += `${orderNotes ? " | " : ""}${couponNote}`;
    }
    if (autoDiscount > 0) {
      orderNotes += `${orderNotes ? " | " : ""}خصم تلقائي: ${autoDiscount.toLocaleString()} د.ع`;
    }

    const orderNumber = `ORD${Date.now()}`;

    // 8. Reserve stock, consume the coupon and insert the order atomically.
    // The authenticated account comes exclusively from auth.getUser() above.
    const { data: orderId, error: orderError } = await supabaseAdmin.rpc("commit_checkout", {
      p_user_id: userId,
      p_coupon: couponTerms,
      p_order: {
        order_number: orderNumber,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_address: customerAddress,
        province,
        delivery_price: deliveryPrice,
        notes: orderNotes || null,
        total_price: totalPrice,
        total_cost: totalCost,
        items: itemsForDb,
      },
    });

    if (orderError || !orderId) {
      if (orderError && ["PT409", "23505", "40001", "40P01"].includes(orderError.code)) {
        return checkoutError("Order details changed", 409);
      }
      console.error("Order transaction failed", orderError?.code);
      return checkoutError("Failed to create order", 500);
    }

    // 9. Send a notification only after the transaction commits.
    try {
      const telegramItems = itemsForDb.map((i) => ({
        name: i.product.name + (i.selectedVariant ? ` (${i.selectedVariant.name})` : ""),
        quantity: i.quantity,
        price: i.product.price * i.quantity,
      }));

      await fetch(`${supabaseUrl}/functions/v1/telegram-notify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${serviceRoleKey}`,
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
        orderId,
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
