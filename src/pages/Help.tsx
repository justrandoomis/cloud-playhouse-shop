import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, CircleHelp, MessageCircle, Search, X } from 'lucide-react';
import { useLanguage, type Language } from '@/context/LanguageContext';
import { normalizeQuery } from '@/lib/catalog';
import Header from '@/components/Header';
import CloudBackground from '@/components/CloudBackground';

const topics = [
  {
    key: 'buy', href: '/', action: 'browseProducts',
    ar: ['كيف أطلب منتجاً؟', 'ابحث باسم المنتج أو الشخصية، ثم افتح صورته. اختر اللون أو المقاس والكمية، وسجّل الدخول لإضافته إلى السلة. راجع العنوان والمبلغ قبل تأكيد الطلب.'],
    ku: ['چۆن بەرهەمێک داوا بکەم؟', 'ناوی بەرهەم یان کەسایەتی بگەڕێ و وێنەکەی بکەرەوە. ڕەنگ یان قەبارە و ژمارە هەڵبژێرە. بچۆ ژوورەوە و زیاد بکە بۆ سەبەتە. پێش پشتڕاستکردنەوە ناونیشان و کۆی گشتی بپشکنە.'],
    en: ['How do I order a product?', 'Search for a product or character and open its photo. Choose an option and quantity, then sign in to add it to your cart. Check the address and total before confirming.'],
  },
  {
    key: 'delivery', href: '/cart', action: 'cart',
    ar: ['كيف تُحسب أجور التوصيل والخصومات؟', 'اختر عنوان التوصيل في السلة لعرض أجور محافظتك. أدخل كود الخصم إن كان لديك واحد. راجع ملخص الطلب بعد تغيير الكمية أو العنوان لأن العروض قد تتغيّر.'],
    ku: ['کرێی گەیاندن و داشکاندن چۆن دیاری دەکرێن؟', 'ناونیشانێک لە سەبەتە هەڵبژێرە تا کرێی گەیاندنی پارێزگاکەت ببینیت. ئەگەر کۆدی داشکاندنت هەیە بینووسە. دوای گۆڕینی ژمارە یان ناونیشان کۆی گشتی بپشکنە.'],
    en: ['How do delivery fees and discounts work?', 'Select a delivery address in your cart to see the rate for your province. Apply a coupon if you have one. Changing the quantity or address can change your discounts, so check the updated summary.'],
  },
  {
    key: 'track', href: '/profile?tab=orders', action: 'myOrders',
    ar: ['أين أتابع طلبي أو ألغيه؟', 'من حسابي افتح طلباتي، وابحث برقم الطلب أو اسم المنتج. افتح التفاصيل لمعرفة الحالة. إذا ظهر زر الإلغاء، اختره ثم أكّد الإلغاء. إذا لم يظهر، أرسل رقم الطلب للدعم في المحادثة الخاصة.'],
    ku: ['چۆن داواکارییەکەم بەدوادا بچم یان هەڵبوەشێنمەوە؟', 'لە هەژمارەکەت داواکارییەکانم بکەرەوە. بە ژمارەی داواکاری یان ناوی بەرهەم بگەڕێ. ئەگەر دوگمەی هەڵوەشاندنەوە دیار بوو، هەڵیبژێرە و پشتڕاستی بکەرەوە. ئەگەر نا، ژمارەکە لە چاتی تایبەت بۆ پشتگیری بنێرە.'],
    en: ['Where can I track or cancel an order?', 'Open My Orders and search by order number or product. Open the details to see its status. If a cancel button is available, select it and confirm. Otherwise, send the order number to support in a private chat.'],
  },
  {
    key: 'address', href: '/profile?tab=addresses', action: 'addresses',
    ar: ['كيف أغيّر عنوان التوصيل؟', 'من حسابي اختر العناوين، ثم أضف عنواناً أو عدّل عنواناً محفوظاً. تأكد من اختيار العنوان الصحيح في السلة. لطلب أرسلته مسبقاً، تواصل مع الدعم.'],
    ku: ['چۆن ناونیشانی گەیاندن بگۆڕم؟', 'لە هەژمارەکەت ناونیشانەکان بکەرەوە. ناونیشانێک زیاد بکە یان دەستکاری بکە و لە سەبەتە هەڵیبژێرە. بۆ داواکاریی نێردراو پەیوەندی بە پشتگیری بکە.'],
    en: ['How can I change my delivery address?', 'Open Addresses in your account, then add or edit an address. Select it in your cart before confirming. Contact support about changes to an order you already submitted.'],
  },
  {
    key: 'preorder', href: '/', action: 'browseProducts',
    ar: ['ماذا يعني طلب مسبق؟', 'إذا نفدت الكمية وكان الحجز متاحاً، يظهر زر طلب مسبق في صفحة المنتج. اختر الخيار المطلوب وأكمل بيانات الحجز. اسأل الدعم عن موعد التوفر قبل الطلب إذا كنت تحتاج المنتج في تاريخ محدد.'],
    ku: ['پێش داواکردن چییە؟', 'ئەگەر کاڵا نەمابێت و پێش داواکردن بەردەست بێت، دوگمەکە لە پەڕەی بەرهەم دەردەکەوێت. هەڵبژاردەکەت دیاری بکە و زانیارییەکان پڕ بکەرەوە. بۆ کاتی بەردەستبوون لە پشتگیری بپرسە.'],
    en: ['What is a preorder?', 'An out-of-stock product may offer a preorder button. Choose your option and complete the reservation form. Ask support about availability before ordering if you need the product by a particular date.'],
  },
  {
    key: 'custom', href: '/special-order', action: 'specialOrder',
    ar: ['لم أجد المنتج، كيف أطلبه؟', 'افتح طلب خاص واكتب اسم الشخصية أو السلسلة واللون والحجم. أضف رابطاً للمنتج إن توفر. احتفظ برقم الطلب لمتابعة التوفر والسعر مع الفريق.'],
    ku: ['بەرهەمەکەم نەدۆزییەوە، چی بکەم؟', 'داوای تایبەت بکەرەوە. ناوی کەسایەتی یان زنجیرە، ڕەنگ و قەبارە بنووسە. ئەگەر بەستەرت هەیە زیادی بکە. ژمارەی داواکاری بپارێزە.'],
    en: ['Can I request an item I can’t find?', 'Open Special order and describe the character, series, color and size. Include a product link if you have one. Keep your request number to check availability and pricing with the team.'],
  },
  {
    key: 'reels', href: '/reels', action: 'reels',
    ar: ['كيف أشاهد الريلز وأفتح المنتج؟', 'مرّر للأعلى أو الأسفل للتنقل بين المقاطع. استخدم زر الصوت للتحكم بالكتم، واضغط على معلومات المنتج لعرض التفاصيل. إذا توقف المقطع، تحقق من الاتصال وأعد المحاولة.'],
    ku: ['چۆن ڕیلز ببینم و بەرهەم بکەمەوە؟', 'بەرەو سەرەوە یان خوارەوە بجوڵێنە بۆ گۆڕینی ڤیدیۆ. بە دوگمەی دەنگ کۆنترۆڵی بکە و زانیاریی بەرهەم بکەرەوە. ئەگەر ڤیدیۆ وەستا پەیوەندییەکەت بپشکنە و هەوڵ بدەوە.'],
    en: ['How do I watch Reels and open a product?', 'Swipe or scroll up and down to change videos. Use the sound control to mute or unmute. Select the product information to open its details. Check your connection and retry if playback stops.'],
  },
  {
    key: 'account', href: '/profile?tab=profile', action: 'myAccount',
    ar: ['كيف أعدّل اسمي أو كلمة المرور؟', 'افتح حسابي وعدّل اسمك ثم احفظ التغييرات. لتغيير كلمة المرور أدخل كلمة المرور الحالية والجديدة وأكّدها. لا تشارك كلمة المرور في المحادثات.'],
    ku: ['چۆن ناو یان وشەی نهێنی بگۆڕم؟', 'هەژمارەکەت بکەرەوە، ناوەکەت دەستکاری بکە و پاشەکەوتی بکە. بۆ گۆڕینی وشەی نهێنی، وشەی ئێستا و نوێ بنووسە و پشتڕاستی بکەرەوە. وشەی نهێنی لە چاتدا مەنووسە.'],
    en: ['How do I edit my name or password?', 'Open your account to edit and save your name. To change your password, enter your current password and confirm a new one. Keep passwords out of chat messages.'],
  },
] as const;

const labels: Record<Language, string[]> = {
  ar: ['كيف نقدر نساعدك؟', 'ابحث في التعليمات', 'لم نجد إجابة مطابقة. جرّب كلمة أخرى أو تواصل معنا.', 'تواصل مع الدعم', 'هل تحتاج مساعدة إضافية؟'],
  ku: ['چۆن یارمەتیت بدەین؟', 'لە ڕێنماییەکان بگەڕێ', 'وەڵام نەدۆزرایەوە. وشەیەکی تر تاقی بکەرەوە یان پەیوەندیمان پێوە بکە.', 'پەیوەندی بە پشتگیری', 'پێویستت بە یارمەتی زیاترە؟'],
  en: ['How can we help?', 'Search the guide', 'No matches. Try another word or ask support.', 'Contact support', 'Need more help?'],
};

export default function Help() {
  const { language, t } = useLanguage();
  const [title, placeholder, empty, contact, ask] = labels[language];
  const [query, setQuery] = useState('');
  const [params, setParams] = useSearchParams();
  const terms = normalizeQuery(query).split(' ');
  const matches = topics.filter(topic => terms.every(term => normalizeQuery(topic[language].join(' ')).includes(term)));

  return (
    <div className="relative min-h-screen">
      <CloudBackground />
      <Header />
      <main className="relative mx-auto max-w-3xl px-4 py-8 lg:py-12">
        <div className="mb-6 text-center">
          <CircleHelp size={32} className="mx-auto mb-3 text-primary" />
          <h1 className="text-3xl font-extrabold">{title}</h1>
        </div>
        <div className="relative mb-5">
          <Search size={19} className="absolute start-4 top-4 text-muted-foreground" />
          <input aria-label={placeholder} className="h-[52px] w-full rounded-2xl border bg-card px-12 placeholder:text-muted-foreground"
            placeholder={placeholder} value={query} onChange={e => setQuery(e.target.value)} />
          {query && <button aria-label={t('clearSearch')} className="absolute end-1.5 top-1.5 grid size-10 place-items-center" onClick={() => setQuery('')}><X size={18} /></button>}
        </div>
        {!matches.length && <p role="status" className="py-10 text-center">{empty}</p>}
        <div className="divide-y overflow-hidden rounded-3xl bg-card shadow-cloud">
          {matches.map(topic => {
            const [question, answer] = topic[language];
            const open = params.get('topic') === topic.key;
            return (
              <section key={topic.key}>
                <h2>
                  <button className="flex w-full items-center justify-between gap-4 p-5 text-start font-bold hover:bg-muted focus-visible:-outline-offset-4"
                    aria-expanded={open} aria-controls={topic.key} onClick={() => setParams(open ? {} : { topic: topic.key }, { replace: true })}>
                    {question}<ChevronDown className={open ? 'shrink-0 rotate-180 text-primary' : 'shrink-0'} size={19} />
                  </button>
                </h2>
                <div id={topic.key} hidden={!open} className="px-5 pb-5">
                  <p className="mb-3 leading-8 text-muted-foreground">{answer}</p>
                  <Link to={topic.href} className="inline-flex items-center gap-2 font-bold text-primary">{t(topic.action)} <ArrowLeft size={17} className="ltr:rotate-180" /></Link>
                </div>
              </section>
            );
          })}
        </div>
        <aside className="my-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-card p-5">
          <span className="font-bold">{ask}</span>
          <Link className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground" to="/global-chat">
            <MessageCircle size={19} />{contact}
          </Link>
        </aside>
      </main>
    </div>
  );
}
