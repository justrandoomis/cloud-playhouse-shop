import { useState } from 'react';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/hooks/useAuth';
import { showBrowserNotification } from '@/lib/serviceWorker';

const copy = {
  ar: {
    title: 'تفعيل الإشعارات',
    desc: 'تلقَّ إشعارات بالعروض أثناء تصفّح المتجر.',
    enable: 'تفعيل',
    later: 'لاحقاً',
    enabled: 'تم تفعيل الإشعارات',
    error: 'تعذّر تفعيل الإشعارات. تحقق من إعدادات المتصفح.',
  },
  ku: {
    title: 'چالاککردنی ئاگاداریەکان',
    desc: 'لە کاتی سەردانی فرۆشگاکە ئاگاداری ئۆفەرەکان ببەوە.',
    enable: 'چالاککردن',
    later: 'دواتر',
    enabled: 'ئاگاداریەکان چالاککران',
    error: 'چالاککردنی ئاگاداریەکان سەرکەوتوو نەبوو. ڕێکخستنەکانی وێبگەڕ بپشکنە.',
  },
  en: {
    title: 'Enable notifications',
    desc: 'Get alerts about offers while you browse the store.',
    enable: 'Enable',
    later: 'Later',
    enabled: 'Notifications enabled',
    error: 'Check your browser settings to enable notifications.',
  },
};

const dismissedKey = 'notification_card_dismissed';

function wasDismissed() {
  try {
    return !!(localStorage.getItem(dismissedKey) || sessionStorage.getItem(dismissedKey));
  } catch {
    return false;
  }
}

const NotificationPermissionCard = () => {
  const { user } = useAuth();
  const { language } = useLanguage();
  const t = copy[language] ?? copy.ar;
  const [dismissed, setDismissed] = useState(wasDismissed);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!user || dismissed || !('Notification' in window) || Notification.permission !== 'default') {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(dismissedKey, 'true');
    } catch {
      // Private browsing may block storage.
    }
  };

  const handleEnable = async () => {
    setPending(true);
    try {
      const permission = await Notification.requestPermission();
      handleDismiss();
      if (permission === 'granted') void showBrowserNotification(t.enabled, t.desc);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <aside className="mx-auto flex max-w-xl flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
      <Bell aria-hidden className="h-5 w-5 shrink-0 text-primary" />
      <div className="min-w-32 flex-1">
        <p className="text-sm font-semibold">{t.title}</p>
        <p className="text-xs text-muted-foreground">{t.desc}</p>
        {failed && <p role="alert" className="text-xs text-destructive">{t.error}</p>}
      </div>
      <div className="flex gap-1">
        <Button size="sm" disabled={pending} onClick={handleEnable}>{t.enable}</Button>
        <Button size="sm" variant="ghost" onClick={handleDismiss}>{t.later}</Button>
      </div>
    </aside>
  );
};

export default NotificationPermissionCard;
