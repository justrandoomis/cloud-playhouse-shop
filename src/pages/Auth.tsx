import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import AuthSheet from '@/components/AuthSheet';
import CloudBackground from '@/components/CloudBackground';

const Auth = () => {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();
  const [showAuth, setShowAuth] = useState(true);

  useEffect(() => {
    if (user && !isLoading) {
      navigate('/');
    }
  }, [user, isLoading, navigate]);

  useEffect(() => {
    // Open the sheet when the page loads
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
        onSuccess={() => navigate('/')}
      />
    </div>
  );
};

export default Auth;
