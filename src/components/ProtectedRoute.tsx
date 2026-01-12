import { ReactNode, useState } from 'react';
import { Cloud, Home } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import AuthSheet from './AuthSheet';

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
}

const ProtectedRoute = ({ children, requireAdmin = false }: ProtectedRouteProps) => {
  const { user, isAdmin, isLoading } = useAuth();
  const [showAuth, setShowAuth] = useState(true);
  const navigate = useNavigate();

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
            <p className="text-muted-foreground mb-4">يرجى تسجيل الدخول للمتابعة</p>
            <Button 
              variant="outline" 
              onClick={() => navigate('/')}
              className="gap-2"
            >
              <Home size={16} />
              العودة للصفحة الرئيسية
            </Button>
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
          <p className="text-muted-foreground mb-4">ليس لديك صلاحية للوصول لهذه الصفحة</p>
          <Button 
            variant="outline" 
            onClick={() => navigate('/')}
            className="gap-2"
          >
            <Home size={16} />
            العودة للصفحة الرئيسية
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default ProtectedRoute;
