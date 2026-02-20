import { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/context/LanguageContext';

const NotificationPermissionCard = () => {
  const { language } = useLanguage();
  const [show, setShow] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');

  useEffect(() => {
    if (!('Notification' in window)) {
      setPermission('unsupported');
      return;
    }
    setPermission(Notification.permission);
    const dismissed = localStorage.getItem('notification_card_dismissed');
    if (Notification.permission === 'default' && !dismissed) {
      setShow(true);
    }
  }, []);

  const handleEnable = async () => {
    if (!('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') {
      setShow(false);
      // Show a test notification
      new Notification(
        language === 'ar' ? 'تم تفعيل الإشعارات!' : language === 'ku' ? 'ئاگاداریەکان چالاککران!' : 'Notifications Enabled!',
        {
          body: language === 'ar' ? 'ستصلك إشعارات بالعروض والتحديثات' : language === 'ku' ? 'ئاگاداریەکانی ئۆفەر و نوێکاریەکان وەردەگریت' : 'You will receive offers and updates',
          icon: '/logo.png',
        }
      );
    } else {
      setShow(false);
    }
  };

  const handleDismiss = () => {
    setShow(false);
    localStorage.setItem('notification_card_dismissed', 'true');
  };

  if (!show || permission !== 'default') return null;

  const texts = {
    ar: {
      title: 'تفعيل الإشعارات',
      desc: 'فعّل الإشعارات لتصلك أحدث العروض والتخفيضات فوراً!',
      enable: 'تفعيل',
      later: 'لاحقاً',
    },
    ku: {
      title: 'چالاککردنی ئاگاداریەکان',
      desc: 'ئاگاداریەکان چالاکبکە بۆ وەرگرتنی نوێترین ئۆفەرەکان!',
      enable: 'چالاککردن',
      later: 'دواتر',
    },
    en: {
      title: 'Enable Notifications',
      desc: 'Enable notifications to get the latest offers and deals instantly!',
      enable: 'Enable',
      later: 'Later',
    },
  };

  const t = texts[language] || texts.ar;

  return (
    <div className="fixed bottom-20 right-4 left-4 sm:left-auto sm:w-80 z-50 animate-in slide-in-from-bottom-4 duration-500">
      <div
        className="bg-card border border-border shadow-xl p-4 backdrop-blur-md"
        style={{ borderRadius: '20px' }}
      >
        <button
          onClick={handleDismiss}
          className="absolute top-3 left-3 text-muted-foreground hover:text-foreground"
        >
          <X size={16} />
        </button>
        <div className="flex items-start gap-3">
          <div
            className="p-3 bg-primary/10 shrink-0"
            style={{ borderRadius: '50%' }}
          >
            <Bell size={24} className="text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-foreground text-sm">{t.title}</h3>
            <p className="text-xs text-muted-foreground mt-1">{t.desc}</p>
            <div className="flex gap-2 mt-3">
              <Button
                size="sm"
                onClick={handleEnable}
                className="gap-1.5 flex-1"
                style={{ borderRadius: '12px' }}
              >
                <Bell size={14} />
                {t.enable}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleDismiss}
                className="flex-1"
                style={{ borderRadius: '12px' }}
              >
                {t.later}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationPermissionCard;
