import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import AuthSheet from '@/components/AuthSheet';
import CloudBackground from '@/components/CloudBackground';

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const product = searchParams.get('product');
  const redirect = searchParams.get('redirect');
  const target = redirect === 'home' && product
    ? `/?product=${encodeURIComponent(product)}`
    : redirect === 'cart' ? '/cart' : redirect === 'chat' ? '/global-chat' : '/';

  if (user) return <Navigate to={target} replace />;

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <AuthSheet
        open
        onOpenChange={open => {
          if (!open) navigate(target, { replace: true });
        }}
      />
    </div>
  );
};

export default Auth;
