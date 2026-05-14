## المشكلة
عند تعديل عنوان موجود والضغط على "حفظ التغييرات"، الزر لا يستجيب — لا يُغلق الحوار ولا تظهر رسالة خطأ. يحدث في صفحتي الملف الشخصي والسلة.

## التشخيص
بعد مراجعة `src/components/AddressManager.tsx` و `src/hooks/useAddresses.tsx`، الكود يبدو سليمًا منطقيًا (الزر يستخدم `isSaving` مع `finally`، و `updateAddress` يُرجع `boolean`). لذا السبب الأرجح أحد التالي:

1. **استثناء صامت في `updateAddress`** يصل إلى `catch` ويظهر toast لكن لا يُغلق الحوار (لأن `setIsDialogOpen(false)` خارج `try/finally` ويُستدعى فقط عند النجاح).
2. **سياسة RLS** على `user_addresses`: السياسة الحالية `FOR ALL ... USING (auth.uid() = user_id)` بدون `WITH CHECK` صريحة. في بعض حالات `UPDATE` قد يفشل التحقق صامتًا فيرجع 0 صفوف بدون رمي خطأ.
3. **توقيت الجلسة**: قد يكون `user.id` مفقودًا لحظة الضغط، فيُرجع `false` صامتًا.

## الإصلاح المقترح

### 1) `src/hooks/useAddresses.tsx` — `updateAddress`
- إضافة `.select()` بعد `update()` للتحقق من عدد الصفوف المُحدَّثة.
- إذا رجع 0 صفوف → رمي خطأ واضح "تعذّر التحديث (صلاحيات)".
- طباعة `console.error` مفصّل + إظهار الخطأ الفعلي في الـ toast بدلاً من رسالة عامة.

### 2) `src/components/AddressManager.tsx` — `handleSubmit`
- نقل `setIsDialogOpen(false)` ليعتمد على نتيجة `success` صراحةً (إذا فشل، نُبقي الحوار مفتوحًا ونعرض toast الخطأ).
- إضافة toast خطأ صريح عند `success === false` (حاليًا لا يوجد — إذا فشل التحديث، لا توجد أي رسالة للمستخدم).

### 3) ترحيل قاعدة البيانات (وقائي)
إضافة سياسة `WITH CHECK` صريحة على `user_addresses` للتأكد من أن `UPDATE` يعمل دومًا للمالك:

```sql
DROP POLICY IF EXISTS "Users can manage their own addresses" ON public.user_addresses;

CREATE POLICY "Users can update their own addresses"
ON public.user_addresses FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can insert their own addresses"
ON public.user_addresses FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own addresses"
ON public.user_addresses FOR DELETE
USING (auth.uid() = user_id);
```

## الملفات المتأثرة
- `src/hooks/useAddresses.tsx` (تحسين معالجة الأخطاء + `.select()`)
- `src/components/AddressManager.tsx` (toast خطأ + إبقاء الحوار مفتوحًا عند الفشل)
- ترحيل SQL لتقسيم سياسات RLS بشكل صريح

## النتيجة المتوقعة
- إذا كانت RLS هي السبب → يعمل الحفظ بعد الترحيل.
- إذا كان شيء آخر → ستظهر رسالة خطأ واضحة للمستخدم وفي الـ console بدلاً من زر صامت، ويمكن تشخيصه فورًا في الجولة التالية.
