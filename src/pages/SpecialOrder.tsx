import { useState, type FormEvent } from 'react';
import { CheckCircle, CircleHelp, PackagePlus, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useLanguage } from '@/context/LanguageContext';
import { formatPhoneInput, isIraqiMobile } from '@/lib/accountPhone';
import { supabase } from '@/integrations/supabase/client';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';

const copy = {
  ar: {
    intro: 'لم تجد ما تبحث عنه؟ أرسل وصف المنتج أو رابطه لنتحقق من توفره وسعره.',
    description: 'وصف المنتج', hint: 'اسم الشخصية، السلسلة، اللون، الحجم…',
    link: 'رابط المنتج', details: 'اكتب وصفاً أو أضف رابطاً للمنتج.',
    invalidLink: 'أدخل رابطاً يبدأ بـ https:// أو http://',
    send: 'إرسال الطلب', sent: 'استلمنا طلبك الخاص',
    keep: 'احتفظ بهذا الرقم لمتابعة طلبك مع الدعم.', another: 'طلب جديد',
    failed: 'تعذّر إرسال الطلب. بقيت بياناتك هنا لتتمكن من المحاولة مجدداً.',
  },
  ku: {
    intro: 'بەرهەمەکەت نەدۆزییەوە؟ وەسف یان بەستەری بەرهەم بنێرە تا نرخ و بەردەستبوونی بپشکنین.',
    description: 'وەسفی بەرهەم', hint: 'ناوی کەسایەتی، زنجیرە، ڕەنگ، قەبارە…',
    link: 'بەستەری بەرهەم', details: 'وەسفێک بنووسە یان بەستەری بەرهەم زیاد بکە.',
    invalidLink: 'بەستەرێک بە https:// یان http:// بنووسە',
    send: 'ناردنی داواکاری', sent: 'داواکاریی تایبەتت وەرگیرا',
    keep: 'ئەم ژمارەیە بپارێزە بۆ بەدواداچوون لەگەڵ پشتگیری.', another: 'داوای نوێ',
    failed: 'ناردن سەرکەوتوو نەبوو. زانیارییەکانت ماون. هەوڵ بدەوە.',
  },
  en: {
    intro: 'Can’t find an item? Send a description or link so we can check its availability and price.',
    description: 'Product description', hint: 'Character, series, color, size…',
    link: 'Product link', details: 'Describe the item or add a product link.',
    invalidLink: 'Enter a link starting with https:// or http://',
    send: 'Send request', sent: 'We received your request',
    keep: 'Keep this number to follow up with support.', another: 'New request',
    failed: 'Couldn’t send your request. Your details are still here. Try again.',
  },
};

export default function SpecialOrderPage() {
  const { t, language } = useLanguage();
  const labels = copy[language];
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [order, setOrder] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = new FormData(event.currentTarget);
    const field = (key: string) => String(form.get(key) || '').trim();
    const customerName = field('name');
    const customerPhone = field('phone');
    const description = field('description');
    const referenceLink = field('link');
    if (!customerName) return setError(t('nameRequired'));
    if (!isIraqiMobile(customerPhone)) return setError(t('phoneValidationInvalid'));
    if (!description && !referenceLink) return setError(labels.details);
    if (referenceLink) {
      try {
        const url = new URL(referenceLink);
        if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return setError(labels.invalidLink);
      } catch {
        return setError(labels.invalidLink);
      }
    }

    setPending(true);
    setError('');
    try {
      const { data: orderNumber, error: numberError } = await supabase.rpc('generate_special_order_number');
      if (numberError || !orderNumber) throw numberError;
      const phone = formatPhoneInput(customerPhone);
      const { error: insertError } = await supabase.from('special_orders').insert({
        order_number: orderNumber, customer_name: customerName, customer_phone: phone,
        description, reference_link: referenceLink, status: 'new', estimated_value: 0, advance_payment: 0,
      });
      if (insertError) throw insertError;
      setOrder(orderNumber);
      // A delayed notification must never prompt the customer to submit a second order.
      void supabase.functions.invoke('telegram-notify', {
        body: { type: 'special_order', orderNumber, customerName, customerPhone: phone, description, referenceLink },
      }).catch(() => console.warn('Special order notification could not be sent'));
    } catch {
      setError(labels.failed);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="relative min-h-screen">
      <CloudBackground />
      <Header />
      <main className="relative mx-auto max-w-2xl px-4 py-7 sm:py-12">
        <div className="mb-6 flex items-center gap-4">
          <div className="rounded-2xl bg-card p-3 text-primary"><PackagePlus size={30} /></div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">{t('specialOrder')}</h1>
        </div>
        {order ? (
          <section role="status" className="rounded-3xl border bg-card p-6 text-center sm:p-10">
            <CheckCircle size={44} className="mx-auto mb-4 text-primary" />
            <h2 className="text-2xl font-bold">{labels.sent}</h2>
            <p className="my-4 text-muted-foreground">{labels.keep}</p>
            <bdi className="block select-all text-xl font-bold text-primary">{order}</bdi>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button variant="outline" onClick={() => setOrder('')}>{labels.another}</Button>
              <Button asChild><Link to="/global-chat">{t('support')}</Link></Button>
            </div>
          </section>
        ) : (
          <form onSubmit={submit} onInput={() => setError('')} className="space-y-5 rounded-3xl border bg-card p-5 shadow-cloud sm:p-8">
            <p className="leading-7 text-muted-foreground">{labels.intro}</p>
            <fieldset disabled={pending} className="grid min-w-0 gap-4 sm:grid-cols-2">
              <label className="space-y-2 font-bold">{t('fullName')}
                <Input required name="name" autoComplete="name" maxLength={120} />
              </label>
              <label className="space-y-2 font-bold">{t('phone')}
                <Input required name="phone" type="tel" placeholder="07XX XXX XXXX" autoComplete="tel" dir="ltr" maxLength={24} />
              </label>
              <label className="space-y-2 font-bold sm:col-span-2">{labels.description}
                <Textarea name="description" placeholder={labels.hint} maxLength={2000} rows={4} />
              </label>
              <label className="space-y-2 font-bold sm:col-span-2">{labels.link}
                <Input name="link" type="url" maxLength={2000} placeholder="https://" dir="ltr" />
              </label>
            </fieldset>
            {error && <p role="alert" className="font-bold text-rose-700 dark:text-rose-300">{error}</p>}
            <Button type="submit" disabled={pending} className="h-12 w-full gap-2 rounded-2xl text-base font-bold">
              <Send size={18} />{pending ? t('submitting') : labels.send}
            </Button>
          </form>
        )}
        <Link to="/help?topic=custom" className="mx-auto mt-6 flex w-fit items-center gap-2 font-bold text-primary">
          <CircleHelp size={18} />{t('topicCustom')}
        </Link>
      </main>
    </div>
  );
}
