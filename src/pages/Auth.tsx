import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import AuthSheet from '@/components/AuthSheet';
import CloudBackground from '@/components/CloudBackground';

const Auth = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, isLoading } = useAuth();
  const [showAuth, setShowAuth] = useState(true);

  const redirectParam = searchParams.get('redirect');
  const productParam = searchParams.get('product');

  useEffect(() => {
    if (user && !isLoading) {
      handleRedirectAfterAuth();
    }
  }, [user, isLoading]);

  const handleRedirectAfterAuth = () => {
    if (redirectParam === 'home' && productParam) {
      navigate(`/?product=${productParam}`);
    } else {
      navigate('/');
    }
  };

  useEffect(() => {
    setShowAuth(true);
  }, []);

  const handleClose = (open: boolean) => {
    if (!open) {
      navigate('/');
    }
  };

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <AuthSheet 
        open={showAuth} 
        onOpenChange={handleClose}
        onSuccess={handleRedirectAfterAuth}
      />
    </div>
  );
};

export default Auth;
