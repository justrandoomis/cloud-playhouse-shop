import { useLanguage } from '@/context/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { LogIn, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

interface LoginRequiredAlertProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string;
}

const LoginRequiredAlert = ({ open, onOpenChange, productId }: LoginRequiredAlertProps) => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleLogin = () => {
    onOpenChange(false);
    navigate(productId ? `/auth?redirect=home&product=${encodeURIComponent(productId)}` : '/auth');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-[380px] overflow-y-auto rounded-3xl border-primary/20 bg-card p-0 sm:rounded-3xl">
        {/* Decorative top gradient */}
        <div className="h-2 bg-gradient-to-r from-primary via-primary/80 to-primary/60" />
        
        <div className="px-6 pt-6 pb-8 text-center">
          {/* Animated icon */}
          <div className="relative mx-auto w-20 h-20 mb-5">
            <div className="absolute inset-0 rounded-full bg-primary/10 animate-[pulse_2s_cubic-bezier(0.4,0,0.6,1)_infinite]" />
            <div className="absolute inset-2 flex items-center justify-center rounded-full bg-primary/20">
              <ShoppingCart className="w-8 h-8 text-primary animate-fade-in" />
            </div>
          </div>

          <DialogHeader className="space-y-3">
            <DialogTitle className="text-xl font-bold text-foreground">
              {t('loginRequired')}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground text-sm leading-relaxed px-2">
              {t('signInToShop')}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-6 flex flex-col gap-3">
            <Button 
              onClick={handleLogin}
              className="w-full h-12 rounded-2xl text-base font-semibold gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
            >
              <LogIn className="w-5 h-5" />
              {t('signIn')}
            </Button>
            <Button 
              variant="ghost" 
              onClick={() => onOpenChange(false)}
              className="w-full h-10 rounded-2xl text-muted-foreground hover:text-foreground"
            >
              {t('cancel')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LoginRequiredAlert;
