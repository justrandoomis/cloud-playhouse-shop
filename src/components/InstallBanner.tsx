import { Download, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { useLanguage } from '@/context/LanguageContext';

const InstallBanner = () => {
  const { canInstall, install } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(false);
  const { t } = useLanguage();
  if (!canInstall || dismissed) return null;

  return (
    <aside className="mx-auto flex max-w-xl flex-wrap items-center gap-3 rounded-2xl border bg-card p-4">
      <Download aria-hidden className="h-5 w-5 shrink-0 text-primary" />
      <div className="min-w-32 flex-1">
        <p className="text-sm font-semibold">{t('installApp')}</p>
        <p className="text-xs text-muted-foreground">{t('installAppDesc')}</p>
      </div>
      <Button size="sm" onClick={install}>{t('install')}</Button>
      <Button variant="ghost" size="icon" aria-label={t('close')} onClick={() => setDismissed(true)}>
        <X aria-hidden className="h-4 w-4" />
      </Button>
    </aside>
  );
};

export default InstallBanner;
