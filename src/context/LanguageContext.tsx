import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { clearProductTranslationCache } from '@/hooks/useProductTranslation';
import { clearCategoryTranslationCache } from '@/hooks/useCategoryTranslation';
import { clearVariantTranslationCache } from '@/hooks/useVariantTranslation';

export type Language = 'ar' | 'ku' | 'en';

interface Translations {
  [key: string]: {
    ar: string;
    ku: string;
    en: string;
  };
}

export const translations: Translations = {
  // Header
  'search': { ar: 'البحث...', ku: 'گەڕان...', en: 'Search...' },
  'myAccount': { ar: 'حسابي', ku: 'هەژمارەکەم', en: 'My Account' },
  'myOrders': { ar: 'طلباتي', ku: 'داواکاریەکانم', en: 'My Orders' },
  'favorites': { ar: 'المفضلة', ku: 'دڵخوازەکان', en: 'Favorites' },
  'addresses': { ar: 'العناوين', ku: 'ناونیشانەکان', en: 'Addresses' },
  'controlPanel': { ar: 'لوحة التحكم', ku: 'پانێڵی کۆنترۆڵ', en: 'Control Panel' },
  'logout': { ar: 'تسجيل الخروج', ku: 'چوونەدەرەوە', en: 'Logout' },
  'login': { ar: 'تسجيل الدخول', ku: 'چوونەژوورەوە', en: 'Login' },
  'notifications': { ar: 'الإشعارات', ku: 'ئاگاداریەکان', en: 'Notifications' },
  'noNotifications': { ar: 'لا توجد إشعارات', ku: 'هیچ ئاگاداریەک نییە', en: 'No notifications' },
  'readAll': { ar: 'قراءة الكل', ku: 'خوێندنەوەی هەموو', en: 'Read all' },
  
  // Products
  'addToCart': { ar: 'أضف إلى السلة', ku: 'زیادکردن بۆ سەبەتە', en: 'Add to Cart' },
  'addedToCart': { ar: 'تمت الإضافة للسلة', ku: 'زیادکرا بۆ سەبەتە', en: 'Added to cart' },
  'outOfStock': { ar: 'نفذ المخزون', ku: 'کۆگا بەتاڵە', en: 'Out of Stock' },
  'inStock': { ar: 'متوفر', ku: 'بەردەستە', en: 'In Stock' },
  'pieces': { ar: 'قطعة', ku: 'دانە', en: 'pieces' },
  'price': { ar: 'السعر', ku: 'نرخ', en: 'Price' },
  'currency': { ar: 'د.ع', ku: 'د.ع', en: 'IQD' },
  'color': { ar: 'اللون', ku: 'ڕەنگ', en: 'Color' },
  'size': { ar: 'المقاس', ku: 'قەبارە', en: 'Size' },
  'selectColor': { ar: 'اختر اللون', ku: 'ڕەنگ هەڵبژێرە', en: 'Select Color' },
  'selectOption': { ar: 'اختر الخيار', ku: 'هەڵبژاردەیەک هەڵبژێرە', en: 'Select Option' },
  'selectSize': { ar: 'اختر المقاس', ku: 'قەبارە هەڵبژێرە', en: 'Select Size' },
  'showMore': { ar: 'عرض المزيد', ku: 'زیاتر ببینە', en: 'Show More' },
  'showLess': { ar: 'عرض أقل', ku: 'کەمتر ببینە', en: 'Show Less' },
  'onlyLeft': { ar: 'متبقي فقط', ku: 'تەنها ماوە', en: 'only left' },
  'available': { ar: 'متوفر في المخزون', ku: 'لە کۆگادا بەردەستە', en: 'In stock' },
  'quantity': { ar: 'الكمية', ku: 'بڕ', en: 'Quantity' },
  'adding': { ar: 'جاري الإضافة...', ku: 'زیادکردن...', en: 'Adding...' },
  'inCart': { ar: 'في السلة', ku: 'لە سەبەتە', en: 'In cart' },
  'dragToClose': { ar: 'اسحب للأسفل للإغلاق', ku: 'بۆ داخستن ڕابکێشە خوارەوە', en: 'Drag down to close' },
  'soldOut': { ar: 'نفد', ku: 'نەما', en: 'Sold out' },
  'favorite': { ar: 'مفضل', ku: 'دڵخواز', en: 'Favorite' },
  'addFavorite': { ar: 'المفضلة', ku: 'دڵخوازەکان', en: 'Favorites' },
  'allProducts': { ar: 'جميع المنتجات', ku: 'هەموو بەرهەمەکان', en: 'All Products' },
  'products': { ar: 'منتج', ku: 'بەرهەم', en: 'products' },
  'noProducts': { ar: 'لا توجد منتجات', ku: 'هیچ بەرهەمێک نییە', en: 'No products' },
  
  // Categories
  'allCategories': { ar: 'جميع الأقسام', ku: 'هەموو بەشەکان', en: 'All Categories' },
  
  // Cart Page
  'cart': { ar: 'السلة', ku: 'سەبەتە', en: 'Cart' },
  'shoppingCart': { ar: 'سلة التسوق', ku: 'سەبەتەی کڕین', en: 'Shopping Cart' },
  'cartEmpty': { ar: 'سلة التسوق فارغة', ku: 'سەبەتەی کڕین بەتاڵە', en: 'Shopping cart is empty' },
  'browseProducts': { ar: 'تصفح المنتجات', ku: 'بەرهەمەکان ببینە', en: 'Browse Products' },
  'backToShopping': { ar: 'العودة للتسوق', ku: 'گەڕانەوە بۆ کڕین', en: 'Back to Shopping' },
  'addNote': { ar: 'إضافة ملاحظة', ku: 'زیادکردنی تێبینی', en: 'Add Note' },
  'editNote': { ar: 'تعديل الملاحظة', ku: 'دەستکاری تێبینی', en: 'Edit Note' },
  'itemNote': { ar: 'ملاحظة خاصة بهذا المنتج...', ku: 'تێبینی تایبەت بەم بەرهەمە...', en: 'Note for this product...' },
  'orderSummary': { ar: 'ملخص الطلب', ku: 'پوختەی داواکاری', en: 'Order Summary' },
  'itemsCount': { ar: 'عدد المنتجات', ku: 'ژمارەی بەرهەمەکان', en: 'Items Count' },
  'total': { ar: 'المجموع', ku: 'کۆی گشتی', en: 'Total' },
  'subtotal': { ar: 'المجموع الفرعي', ku: 'کۆی لاوەکی', en: 'Subtotal' },
  'deliveryFee': { ar: 'التوصيل', ku: 'گەیاندن', en: 'Delivery' },
  'notSpecified': { ar: 'غير محدد', ku: 'دیاری نەکراو', en: 'Not specified' },
  'confirmOrder': { ar: 'تأكيد الطلب', ku: 'دڵنیاکردنەوەی داواکاری', en: 'Confirm Order' },
  'submitting': { ar: 'جاري الإرسال...', ku: 'ناردن...', en: 'Submitting...' },
  'checkout': { ar: 'إتمام الطلب', ku: 'تەواوکردنی داواکاری', en: 'Checkout' },
  'continueShopping': { ar: 'متابعة التسوق', ku: 'بەردەوامبوون لە کڕین', en: 'Continue Shopping' },
  'orderSuccess': { ar: 'تم إرسال طلبك بنجاح!', ku: 'داواکاریەکەت بە سەرکەوتوویی نێردرا!', en: 'Your order was sent successfully!' },
  'orderNumberLabel': { ar: 'رقم الطلب:', ku: 'ژمارەی داواکاری:', en: 'Order Number:' },
  'willContactYou': { ar: 'سنتواصل معك قريباً لتأكيد الطلب والتوصيل', ku: 'زوو پەیوەندیت پێوە دەکەین بۆ دڵنیاکردنەوە و گەیاندن', en: 'We will contact you soon to confirm the order and delivery' },
  'backToShop': { ar: 'العودة للتسوق', ku: 'گەڕانەوە بۆ کڕین', en: 'Back to Shop' },
  'addDeliveryAddress': { ar: 'يرجى إضافة عنوان توصيل', ku: 'تکایە ناونیشانی گەیاندن زیادبکە', en: 'Please add a delivery address' },
  'addProductsFirst': { ar: 'أضف منتجات إلى السلة أولاً', ku: 'سەرەتا بەرهەم زیادبکە بۆ سەبەتە', en: 'Add products to cart first' },
  'confirmOrderTitle': { ar: 'تأكيد الطلب', ku: 'دڵنیاکردنەوەی داواکاری', en: 'Confirm Order' },
  'confirmOrderMessage': { ar: 'هل أنت متأكد من إرسال الطلب؟', ku: 'دڵنیای لە ناردنی داواکاری؟', en: 'Are you sure you want to submit the order?' },
  
  // Favorites Page
  'favoritesPage': { ar: 'المفضلة', ku: 'دڵخوازەکان', en: 'Favorites' },
  'noFavorites': { ar: 'لا توجد منتجات في المفضلة', ku: 'هیچ بەرهەمێک لە دڵخوازەکان نییە', en: 'No products in favorites' },
  'backToHome': { ar: 'العودة للرئيسية', ku: 'گەڕانەوە بۆ سەرەکی', en: 'Back to Home' },
  
  // Profile Page
  'profilePage': { ar: 'حسابي', ku: 'هەژمارەکەم', en: 'My Account' },
  'personalInfo': { ar: 'المعلومات الشخصية', ku: 'زانیاری کەسی', en: 'Personal Info' },
  'myProfile': { ar: 'الملف الشخصي', ku: 'پڕۆفایل', en: 'Profile' },
  'changePassword': { ar: 'تغيير كلمة المرور', ku: 'گۆڕینی وشەی نهێنی', en: 'Change Password' },
  'currentPassword': { ar: 'كلمة المرور الحالية', ku: 'وشەی نهێنی ئێستا', en: 'Current Password' },
  'newPassword': { ar: 'كلمة المرور الجديدة', ku: 'وشەی نهێنی نوێ', en: 'New Password' },
  'confirmPassword': { ar: 'تأكيد كلمة المرور', ku: 'دڵنیاکردنەوەی وشەی نهێنی', en: 'Confirm Password' },
  'changeAvatar': { ar: 'يرجى تسجيل الدخول لتغيير الصورة', ku: 'تکایە بچۆرەژوورەوە بۆ گۆڕینی وێنە', en: 'Please login to change avatar' },
  'orderDetails': { ar: 'تفاصيل الطلب', ku: 'وردەکاری داواکاری', en: 'Order Details' },
  'noOrdersYet': { ar: 'لا توجد طلبات حتى الآن', ku: 'هیچ داواکاریەک نییە تا ئێستا', en: 'No orders yet' },
  'dataSaved': { ar: 'تم حفظ البيانات بنجاح', ku: 'زانیاریەکان پاشەکەوتکران', en: 'Data saved successfully' },
  'passwordChanged': { ar: 'تم تغيير كلمة المرور بنجاح', ku: 'وشەی نهێنی گۆڕدرا بە سەرکەوتوویی', en: 'Password changed successfully' },
  'fillAllFields': { ar: 'يرجى ملء جميع الحقول', ku: 'تکایە هەموو خانەکان پڕبکەوە', en: 'Please fill all fields' },
  'passwordMismatch': { ar: 'كلمة المرور الجديدة غير متطابقة', ku: 'وشەی نهێنی نوێ یەک ناگرنەوە', en: 'New passwords do not match' },
  'passwordTooShort': { ar: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل', ku: 'وشەی نهێنی دەبێت لانیکەم ٦ پیت بێت', en: 'Password must be at least 6 characters' },
  'usedForLogin': { ar: 'يُستخدم لتسجيل الدخول والتواصل معك', ku: 'بۆ چوونەژوورەوە و پەیوەندیکردن بەکاردێت', en: 'Used for login and contacting you' },
  
  // Order Status
  'orderNumber': { ar: 'رقم الطلب', ku: 'ژمارەی داواکاری', en: 'Order Number' },
  'orderDate': { ar: 'تاريخ الطلب', ku: 'بەرواری داواکاری', en: 'Order Date' },
  'orderStatus': { ar: 'حالة الطلب', ku: 'بارودۆخی داواکاری', en: 'Order Status' },
  'orderPlaced': { ar: 'تم الطلب بنجاح', ku: 'داواکاری سەرکەوتوو بوو', en: 'Order placed successfully' },
  'pending': { ar: 'قيد الانتظار', ku: 'چاوەڕوانی', en: 'Pending' },
  'processing': { ar: 'قيد المعالجة', ku: 'لە ڕێکخستندایە', en: 'Processing' },
  'shipped': { ar: 'تم الشحن', ku: 'نێردرا', en: 'Shipped' },
  'delivered': { ar: 'تم التوصيل', ku: 'گەیەندرا', en: 'Delivered' },
  'cancelled': { ar: 'ملغي', ku: 'هەڵوەشاوەتەوە', en: 'Cancelled' },
  'returned': { ar: 'مرتجع', ku: 'گەڕێندراوەتەوە', en: 'Returned' },
  
  // Address Manager
  'deliveryAddresses': { ar: 'عناوين التوصيل', ku: 'ناونیشانی گەیاندن', en: 'Delivery Addresses' },
  'addAddress': { ar: 'إضافة عنوان', ku: 'زیادکردنی ناونیشان', en: 'Add Address' },
  'addNewAddress': { ar: 'إضافة عنوان جديد', ku: 'زیادکردنی ناونیشانی نوێ', en: 'Add New Address' },
  'editAddress': { ar: 'تعديل العنوان', ku: 'دەستکاری ناونیشان', en: 'Edit Address' },
  'noAddresses': { ar: 'لا توجد عناوين محفوظة', ku: 'هیچ ناونیشانێک پاشەکەوتنەکراوە', en: 'No saved addresses' },
  'loginToManageAddresses': { ar: 'يرجى تسجيل الدخول لإدارة العناوين', ku: 'تکایە بچۆرەژوورەوە بۆ بەڕێوەبردنی ناونیشانەکان', en: 'Please login to manage addresses' },
  'setAsDefault': { ar: 'تعيين كافتراضي', ku: 'وەک بنەڕەتی دیاری بکە', en: 'Set as default' },
  'defaultAddress': { ar: 'افتراضي', ku: 'بنەڕەتی', en: 'Default' },
  'deliveryPrice': { ar: 'سعر التوصيل:', ku: 'نرخی گەیاندن:', en: 'Delivery Price:' },
  'addressUpdated': { ar: 'تم تحديث العنوان بنجاح', ku: 'ناونیشان نوێکرایەوە بە سەرکەوتوویی', en: 'Address updated successfully' },
  'addressAdded': { ar: 'تم إضافة العنوان بنجاح', ku: 'ناونیشان زیادکرا بە سەرکەوتوویی', en: 'Address added successfully' },
  'addressDeleted': { ar: 'تم حذف العنوان', ku: 'ناونیشان سڕدرایەوە', en: 'Address deleted' },
  'addressSetDefault': { ar: 'تم تعيين العنوان كافتراضي', ku: 'ناونیشان وەک بنەڕەتی دیاریکرا', en: 'Address set as default' },
  'saveAddress': { ar: 'إضافة العنوان', ku: 'زیادکردنی ناونیشان', en: 'Add Address' },
  'saveChanges': { ar: 'حفظ التغييرات', ku: 'پاشەکەوتکردنی گۆڕانکاریەکان', en: 'Save Changes' },
  'saving': { ar: 'جاري الحفظ...', ku: 'پاشەکەوتکردن...', en: 'Saving...' },
  
  // Customer info
  'fullName': { ar: 'الاسم الكامل', ku: 'ناوی تەواو', en: 'Full Name' },
  'phone': { ar: 'رقم الهاتف', ku: 'ژمارەی تەلەفۆن', en: 'Phone' },
  'province': { ar: 'المحافظة', ku: 'پارێزگا', en: 'Province' },
  'selectProvince': { ar: 'اختر المحافظة', ku: 'پارێزگا هەڵبژێرە', en: 'Select Province' },
  'address': { ar: 'العنوان', ku: 'ناونیشان', en: 'Address' },
  'nearestLandmark': { ar: 'أقرب نقطة دالة', ku: 'نزیکترین شوێنی دیار', en: 'Nearest Landmark' },
  'landmarkExample': { ar: 'مثال: قرب جامع الكوفة', ku: 'نموونە: نزیک مزگەوتی کوفە', en: 'Example: Near Kufa Mosque' },
  'detailedAddress': { ar: 'العنوان التفصيلي', ku: 'ناونیشانی ورد', en: 'Detailed Address' },
  'addressDetails': { ar: 'الحي، الشارع، رقم البناية...', ku: 'گەڕەک، شەقام، ژمارەی بینا...', en: 'Neighborhood, street, building number...' },
  'notes': { ar: 'ملاحظات', ku: 'تێبینیەکان', en: 'Notes' },
  'requiredFields': { ar: 'يرجى ملء الحقول المطلوبة', ku: 'تکایە خانە پێویستەکان پڕبکەوە', en: 'Please fill required fields' },
  'loginToSaveAddress': { ar: 'يرجى تسجيل الدخول لحفظ العنوان', ku: 'تکایە بچۆرەژوورەوە بۆ پاشەکەوتکردنی ناونیشان', en: 'Please login to save address' },
  
  // Support Chat
  'supportTitle': { ar: 'دعم Cute Smile', ku: 'یارمەتی Cute Smile', en: 'Cute Smile Support' },
  'supportSubtitle': { ar: 'نحن هنا لمساعدتك', ku: 'ئێمە لێرەین بۆ یارمەتیدانت', en: 'We are here to help you' },
  'tellUsAboutYou': { ar: 'أخبرنا عن نفسك لنتمكن من مساعدتك', ku: 'باسمان بڵێ بۆ یارمەتیدانت', en: 'Tell us about yourself so we can help you' },
  'yourName': { ar: 'اسمك *', ku: 'ناوت *', en: 'Your Name *' },
  'phoneOptional': { ar: 'رقم الهاتف (اختياري)', ku: 'ژمارەی تەلەفۆن (ئارەزوومەندانە)', en: 'Phone (optional)' },
  'startChat': { ar: 'ابدأ المحادثة', ku: 'گفتوگۆ دەست پێبکە', en: 'Start Chat' },
  'enterYourName': { ar: 'يرجى إدخال اسمك', ku: 'تکایە ناوت بنووسە', en: 'Please enter your name' },
  'hello': { ar: 'مرحباً', ku: 'سڵاو', en: 'Hello' },
  'howCanWeHelp': { ar: 'كيف يمكننا مساعدتك؟', ku: 'چۆن دەتوانین یارمەتیت بدەین؟', en: 'How can we help you?' },
  'typeYourMessage': { ar: 'اكتب رسالتك...', ku: 'پەیامەکەت بنووسە...', en: 'Type your message...' },
  'attachedImage': { ar: 'صورة مرفقة', ku: 'وێنەی هاوپێچکراو', en: 'Attached image' },
  'imageOnly': { ar: 'يرجى اختيار صورة فقط', ku: 'تکایە تەنها وێنە هەڵبژێرە', en: 'Please select an image only' },
  'imageTooLarge': { ar: 'حجم الصورة يجب أن يكون أقل من 5 ميجابايت', ku: 'قەبارەی وێنە دەبێت کەمتر لە ٥ مێگابایت بێت', en: 'Image size must be less than 5MB' },
  'uploadFailed': { ar: 'فشل في رفع الصورة', ku: 'بارکردنی وێنە سەرنەکەوت', en: 'Failed to upload image' },
  'loginRequired': { ar: 'تسجيل الدخول مطلوب', ku: 'چوونەژوورەوە پێویستە', en: 'Login Required' },
  'loginToChat': { ar: 'يرجى تسجيل الدخول للتحدث مع الدعم', ku: 'تکایە بچۆرەژوورەوە بۆ قسەکردن لەگەڵ پشتگیری', en: 'Please login to chat with support' },
  
  // Coupons
  'couponCode': { ar: 'كود الخصم', ku: 'کۆدی داشکاندن', en: 'Coupon Code' },
  'apply': { ar: 'تطبيق', ku: 'جێبەجێکردن', en: 'Apply' },
  'discount': { ar: 'الخصم', ku: 'داشکاندن', en: 'Discount' },
  'support': { ar: 'الدعم', ku: 'یارمەتی', en: 'Support' },
  'sendMessage': { ar: 'إرسال رسالة', ku: 'ناردنی پەیام', en: 'Send Message' },
  'typeMessage': { ar: 'اكتب رسالتك...', ku: 'پەیامەکەت بنووسە...', en: 'Type your message...' },
  
  // Auth
  'signIn': { ar: 'تسجيل الدخول', ku: 'چوونەژوورەوە', en: 'Sign In' },
  'signUp': { ar: 'إنشاء حساب', ku: 'هەژمار دروستبکە', en: 'Sign Up' },
  'newAccount': { ar: 'حساب جديد', ku: 'هەژماری نوێ', en: 'New Account' },
  'email': { ar: 'البريد الإلكتروني', ku: 'ئیمەیڵ', en: 'Email' },
  'password': { ar: 'كلمة المرور', ku: 'وشەی نهێنی', en: 'Password' },
  'forgotPassword': { ar: 'نسيت كلمة المرور؟', ku: 'وشەی نهێنیت لەبیرچووە؟', en: 'Forgot Password?' },
  'signingIn': { ar: 'جاري تسجيل الدخول...', ku: 'چاوەڕوانبە...', en: 'Signing in...' },
  'creatingAccount': { ar: 'جاري إنشاء الحساب...', ku: 'چاوەڕوانبە...', en: 'Creating account...' },
  'welcomeToStore': { ar: 'مرحباً بك في متجرنا', ku: 'بەخێربێیت بۆ فرۆشگاکەمان', en: 'Welcome to our store' },
  'enterFullName': { ar: 'أدخل اسمك الكامل', ku: 'ناوی تەواوت بنووسە', en: 'Enter your full name' },
  'confirmPhoneNumber': { ar: 'تأكيد رقم الهاتف', ku: 'دووبارەکردنی ژمارەی مۆبایل', en: 'Confirm Phone Number' },
  'reenterPhone': { ar: 'أعد إدخال رقم الهاتف', ku: 'ژمارەی مۆبایل دووبارە بنووسە', en: 'Re-enter phone number' },
  'minChars': { ar: '6 أحرف على الأقل', ku: 'لانیکەم ٦ پیت', en: 'At least 6 characters' },
  'loginError': { ar: 'خطأ في تسجيل الدخول', ku: 'هەڵە لە چوونەژوورەوە', en: 'Login error' },
  'invalidCredentials': { ar: 'رقم الهاتف أو كلمة المرور غير صحيحة', ku: 'ژمارەی مۆبایل یان وشەی نهێنی هەڵەیە', en: 'Invalid phone or password' },
  'loginSuccess': { ar: 'تم تسجيل الدخول بنجاح!', ku: 'بە سەرکەوتوویی چوویتەژوورەوە!', en: 'Logged in successfully!' },
  'signupError': { ar: 'خطأ في إنشاء الحساب', ku: 'هەڵە لە دروستکردنی هەژمار', en: 'Signup error' },
  'phoneAlreadyRegistered': { ar: 'هذا الرقم مسجل بالفعل', ku: 'ئەم ژمارەیە پێشتر تۆمارکراوە', en: 'Phone already registered' },
  'signupSuccess': { ar: 'تم إنشاء الحساب بنجاح!', ku: 'هەژمار بە سەرکەوتوویی دروستکرا!', en: 'Account created successfully!' },
  'phoneValidationMin': { ar: 'رقم الهاتف يجب أن يكون 9 أرقام على الأقل', ku: 'ژمارەی مۆبایل دەبێت ٩ ژمارە بێت', en: 'Phone must be at least 9 digits' },
  'phoneValidationMax': { ar: 'رقم الهاتف طويل جداً', ku: 'ژمارەی مۆبایل زۆر درێژە', en: 'Phone number too long' },
  'phoneValidationInvalid': { ar: 'رقم الهاتف غير صالح - يجب أن يبدأ بـ 964 أو 07 أو 7', ku: 'ژمارەی مۆبایل هەڵەیە', en: 'Invalid phone - must start with 964, 07 or 7' },
  'passwordValidation': { ar: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل', ku: 'وشەی نهێنی دەبێت ٦ پیت بێت', en: 'Password must be at least 6 characters' },
  'nameRequired': { ar: 'الاسم مطلوب', ku: 'ناو پێویستە', en: 'Name is required' },
  'phoneMismatch': { ar: 'رقم الهاتف غير متطابق', ku: 'ژمارەی مۆبایل یەک ناگرێتەوە', en: 'Phone numbers do not match' },
  
  // Profile
  'profile': { ar: 'الملف الشخصي', ku: 'پڕۆفایل', en: 'Profile' },
  'editProfile': { ar: 'تعديل الملف', ku: 'دەستکاری پڕۆفایل', en: 'Edit Profile' },
  
  // Common
  'welcome': { ar: 'مرحباً بك!', ku: 'بەخێربێیت!', en: 'Welcome!' },
  'loading': { ar: 'جاري التحميل...', ku: 'بارکردن...', en: 'Loading...' },
  'error': { ar: 'خطأ', ku: 'هەڵە', en: 'Error' },
  'success': { ar: 'تم بنجاح', ku: 'سەرکەوتوو بوو', en: 'Success' },
  'cancel': { ar: 'إلغاء', ku: 'پاشگەزبوونەوە', en: 'Cancel' },
  'confirm': { ar: 'تأكيد', ku: 'دڵنیاکردنەوە', en: 'Confirm' },
  'delete': { ar: 'حذف', ku: 'سڕینەوە', en: 'Delete' },
  'edit': { ar: 'تعديل', ku: 'دەستکاری', en: 'Edit' },
  'save': { ar: 'حفظ', ku: 'پاشەکەوتکردن', en: 'Save' },
  'close': { ar: 'إغلاق', ku: 'داخستن', en: 'Close' },
  'back': { ar: 'رجوع', ku: 'گەڕانەوە', en: 'Back' },
  'next': { ar: 'التالي', ku: 'دواتر', en: 'Next' },
  'previous': { ar: 'السابق', ku: 'پێشتر', en: 'Previous' },
  'yes': { ar: 'نعم', ku: 'بەڵێ', en: 'Yes' },
  'no': { ar: 'لا', ku: 'نەخێر', en: 'No' },
  
  // Music
  'music': { ar: 'الموسيقى', ku: 'مۆسیقا', en: 'Music' },
  'playMusic': { ar: 'تشغيل الموسيقى', ku: 'لێدانی مۆسیقا', en: 'Play Music' },
  'pauseMusic': { ar: 'إيقاف الموسيقى', ku: 'وەستاندنی مۆسیقا', en: 'Pause Music' },

  // PWA Install
  'installApp': { ar: 'أضف التطبيق للشاشة الرئيسية', ku: 'ئەپڵیکەیشن زیاد بکە بۆ شاشەی سەرەکی', en: 'Add app to home screen' },
  'installAppDesc': { ar: 'وصول أسرع بدون متصفح', ku: 'دەستگەیشتنی خێراتر بێ وێبگەڕ', en: 'Faster access without browser' },
  'install': { ar: 'تثبيت', ku: 'دامەزراندن', en: 'Install' },

  // Cart Progress Bar
  'freeDelivery': { ar: 'توصيل مجاني!', ku: 'گەیاندنی بەلاش!', en: 'Free Delivery!' },
  'whenOrderReaches': { ar: 'عند الطلب بـ', ku: 'کاتێک داواکاری دەگاتە', en: 'When order reaches' },
  'saveOnDelivery': { ar: 'وفّر بالتوصيل', ku: 'لە گەیاندن پاشەکەوت بکە', en: 'Save on delivery' },
  'addAmount': { ar: 'أضف', ku: 'زیاد بکە', en: 'Add' },
  'toGet': { ar: 'للحصول على', ku: 'بۆ بەدەستهێنانی', en: 'to get' },
  'bestDeliveryOffer': { ar: 'حصلت على أفضل عرض توصيل!', ku: 'باشترین ئۆفەری گەیاندنت بەدەستهێنا!', en: 'You got the best delivery offer!' },
  'allOffersUnlocked': { ar: 'حصلت على جميع المزايا!', ku: 'هەموو تایبەتمەندییەکانت بەدەستهێنا!', en: 'All offers unlocked!' },
  'milestone': { ar: 'المرحلة', ku: 'قۆناغ', en: 'Step' },
  'autoDiscount': { ar: 'خصم إضافي', ku: 'داشکاندنی زیادە', en: 'Extra Discount' },
  'deliveryDiscount': { ar: 'خصم توصيل', ku: 'داشکاندنی گەیاندن', en: 'Delivery Discount' },
  'deliveryDiscountUnlocked': { ar: '🎉 تم تفعيل خصم التوصيل!', ku: '🎉 داشکاندنی گەیاندن چالاک کرا!', en: '🎉 Delivery discount unlocked!' },
  'extraDiscount': { ar: 'خصم إضافي', ku: 'داشکاندنی زیادە', en: 'Extra Discount' },
  'extraDiscountUnlocked': { ar: '🎉 تم تفعيل الخصم الإضافي', ku: '🎉 داشکاندنی زیادە چالاک کرا', en: '🎉 Extra discount unlocked' },

  // Review reminder (order success)
  'dontForgetReview': { ar: 'لا تنسَ تقييم المنتجات!', ku: 'هەڵسەنگاندنی بەرهەمەکان لەبیر مەکە!', en: "Don't forget to review products!" },
  'reviewRewardHint': { ar: 'عند وصول طلبك، قم بتقييم المنتجات واحصل على خصومات وهدايا مميزة!', ku: 'کاتێک داواکاریەکەت دەگات، بەرهەمەکان هەڵبسەنگێنە و داشکاندن و دیارییەکی تایبەت بەدەستبهێنە!', en: 'When your order arrives, review the products and get special discounts and gifts!' },
  'discountsAndGifts': { ar: 'خصومات وهدايا', ku: 'داشکاندن و دیاری', en: 'discounts and gifts' },
  'photosEqualGift': { ar: 'صور = هدية', ku: 'وێنە = دیاری', en: 'Photos = Gift' },
  'videoEqualBiggerGift': { ar: 'فيديو = هدية أكبر!', ku: 'ڤیدیۆ = دیاریەکی گەورەتر!', en: 'Video = Bigger Gift!' },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  dir: 'rtl' | 'ltr';
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('app_language');
    return (saved as Language) || 'ar';
  });

  // Wrap setLanguage to clear caches when language changes
  const setLanguage = useCallback((newLang: Language) => {
    if (newLang !== language) {
      // Clear all translation caches for fresh translations
      clearProductTranslationCache();
      clearCategoryTranslationCache();
      clearVariantTranslationCache();
    }
    setLanguageState(newLang);
  }, [language]);

  useEffect(() => {
    localStorage.setItem('app_language', language);
    document.documentElement.dir = language === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = language;
  }, [language]);

  const t = (key: string): string => {
    return translations[key]?.[language] || key;
  };

  const dir = language === 'en' ? 'ltr' : 'rtl';

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, dir }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};