import { Fragment, ReactNode, useState } from 'react';
import { Cloud, Home } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import AuthSheet from './AuthSheet';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

const ProtectedRoute = ({ children, requireAdmin = false }: ProtectedRouteProps) => {
  const { user, isAdmin, isLoading, checkingAdmin, adminCheckFailed, retryAdminCheck } = useAuth();
  const { t } = useLanguage();
  const [showAuth, setShowAuth] = useState(true);

  if (isLoading || (requireAdmin && checkingAdmin)) {
    return (
      <div className="min-h-screen flex items-center justify-center" role="status">
        <Cloud size={48} className="text-primary animate-pulse" />
        <span className="sr-only">{t('loading')}</span>
      </div>
    );
  }

  if (user && (!requireAdmin || isAdmin)) {
    return <Fragment key={user.id}>{children}</Fragment>;
  }

  return (
    <main className="min-h-screen grid place-items-center bg-background px-4">
      <div className="text-center space-y-4">
        <Cloud size={64} className="text-primary mx-auto" />
        <h1>{t(!user ? 'loginRequired' : adminCheckFailed ? 'accountLoadError' : 'accessDenied')}</h1>
        <div className="flex flex-wrap justify-center gap-2">
          {!user && <Button onClick={() => setShowAuth(true)}>{t('signIn')}</Button>}
          {user && adminCheckFailed && <Button onClick={retryAdminCheck}>{t('retryAccount')}</Button>}
          <Button asChild variant="outline" className="gap-2">
            <Link to="/"><Home size={16} />{t('backToHome')}</Link>
          </Button>
        </div>
      </div>
      {!user && <AuthSheet open={showAuth} onOpenChange={setShowAuth} />}
    </main>
  );
};

export default ProtectedRoute;
