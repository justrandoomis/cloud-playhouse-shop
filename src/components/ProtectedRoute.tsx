import { ReactNode, useState } from 'react';
import { Cloud } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import AuthSheet from './AuthSheet';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

const ProtectedRoute = ({ children, requireAdmin = false }: ProtectedRouteProps) => {
  const { user, isAdmin, isLoading } = useAuth();
  const [showAuth, setShowAuth] = useState(true);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Cloud size={48} className="text-primary animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center">
            <Cloud size={64} className="text-primary/30 mx-auto mb-4" />
            <p className="text-muted-foreground">يرجى تسجيل الدخول للمتابعة</p>
          </div>
        </div>
        <AuthSheet 
          open={showAuth} 
          onOpenChange={setShowAuth}
        />
      </>
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Cloud size={64} className="text-destructive/30 mx-auto mb-4" />
          <p className="text-muted-foreground">ليس لديك صلاحية للوصول لهذه الصفحة</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
