
# خطة: نظام الطلب المسبق (Pre-Order)

## نظرة عامة
عند نفاد مخزون منتج، يظهر زر "اطلب مسبقاً" بدل إخفاء المنتج. الطلبات المسبقة تُحفظ في جدول منفصل وتُدار من قسم جديد في لوحة الإدارة، بحالات مخصصة.

## 1. قاعدة البيانات

### تحديث جدول `products`
- إضافة `preorder_enabled boolean default true` — للتحكم اليدوي بتعطيل الطلب المسبق لمنتج معين.

### تحديث الـ view `products_public`
- إظهار المنتجات التي `stock = 0` عندما `preorder_enabled = true` (مع علامة تدل أنها للطلب المسبق).

### جدول جديد `preorders`
أعمدة رئيسية:
- `order_number` (PO-0001, PO-0002 ...)
- `user_id`, `customer_name`, `customer_phone`, `customer_address`, `province`
- `product_id`, `product_snapshot jsonb` (الاسم، الصورة، الـ variant، السعر، الكمية)
- `quantity`, `unit_price`, `delivery_price`, `total_price`
- `status text` — حالات مخصصة: `new`, `awaiting_stock`, `available`, `shipped`, `completed`, `cancelled`
- `notes`, `admin_notes`
- `created_at`, `updated_at`

### RLS & GRANTs
- المستخدمون: إنشاء وعرض طلباتهم فقط.
- الأدمن: إدارة كاملة.
- GRANTs للـ `authenticated` و `service_role`.

### Function: `generate_preorder_number()` (SECURITY DEFINER)
يولّد `PO-XXXX` بالترتيب.

### Edge Function: `create-preorder`
- يتحقق من JWT.
- يتحقق أن المنتج فعلاً `stock = 0` وأن `preorder_enabled = true`.
- يحسب السعر من الـ DB (لا يثق بالعميل).
- يحسب الـ delivery من `delivery_prices`.
- يُدرج الصف ويُرسل إشعار Telegram.

## 2. الواجهة الأمامية

### `ProductCard.tsx` و `ProductSheet.tsx`
- إذا `stock === 0` و `preorder_enabled === true`:
  - بدل بادج "نفد المخزون" → بادج "متاح للطلب المسبق" (لون مميز amber/violet).
  - زر "اطلب مسبقاً" بدل "أضف للسلة".
  - عند الضغط: يفتح `PreorderSheet` (شيت منفصل خاص بالطلب المسبق).
- إذا `stock === 0` و `preorder_enabled === false`: يبقى السلوك الحالي (مخفي).

### `PreorderSheet.tsx` (مكوّن جديد)
نموذج طلب مستقل (لا يمر بالسلة):
- يتطلب تسجيل الدخول (نفس `LoginRequiredAlert`).
- يستخدم العنوان الافتراضي من `user_addresses` مع إمكانية التغيير.
- اختيار الكمية والـ variant إن وُجد.
- ملخص: السعر × الكمية + التوصيل = المجموع.
- زر "تأكيد الطلب المسبق" → يستدعي `create-preorder`.
- بعد النجاح: toast + تحويل لصفحة "طلباتي".

### `Profile.tsx`
- إضافة تبويب/قسم "طلباتي المسبقة" بجانب الطلبات العادية، مع عرض الحالة وزر الإلغاء (متاح في حالتَي `new` و `awaiting_stock`).

## 3. لوحة الإدارة

### صفحة جديدة `src/pages/admin/Preorders.tsx`
- جدول/كروت بنفس نمط `Orders.tsx`.
- فلترة بالحالة + بحث.
- تعديل الحالة من قائمة منسدلة بالحالات المخصصة:
  - 🆕 جديد
  - ⏳ بانتظار التوفر
  - ✅ متوفر — جاهز للشحن
  - 🚚 تم الشحن
  - ✔️ مكتمل
  - ❌ ملغي
- عند تغيير الحالة إلى `available` يمكن إرسال إشعار تلقائي للعميل (toast + notification).
- أزرار نسخ سريع (اسم، هاتف، عنوان) مثل صفحة الطلبات.
- ربط في `AdminLayout` بأيقونة ⏰ "الطلبات المسبقة".

### في صفحة المنتجات بالأدمن
- إضافة سويتش `preorder_enabled` لكل منتج (افتراضي: مفعّل).

## 4. ربط بالأنظمة الموجودة
- Telegram: إشعار للأدمن عند طلب مسبق جديد + إشعار للعميل عند توفر المنتج.
- Translation: الحالات مترجمة عربي/كردي/إنجليزي.
- Memory: تحديث `mem://features/stock-control-architecture` و إضافة `mem://features/preorder-system`.

## ملاحظات تقنية
- الطلبات المسبقة منفصلة كلياً عن `orders` ولا تظهر في تقارير الأرباح حتى تتحول إلى `completed` (يمكن لاحقاً ربطها).
- لا يتم خصم من المخزون (المخزون = 0 أصلاً).
- عند توفر المنتج لاحقاً، الأدمن يحوّل الطلب يدوياً إلى `available` ثم `shipped`.
