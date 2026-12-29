import { Link } from 'react-router-dom';
import { useLanguage } from '@/context/LanguageContext';

export default function NotFound() {
  const { t } = useLanguage();
  return (
    <main className="grid min-h-screen place-content-center gap-4 text-center">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-xl">{t('pageMissing')}</p>
      <Link to="/" className="text-primary underline">{t('backToHome')}</Link>
    </main>
  );
}
