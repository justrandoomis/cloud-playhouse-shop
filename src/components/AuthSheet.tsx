import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cloud, Phone, Lock, User, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { z } from 'zod';

interface AuthSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const AuthSheet = ({ open, onOpenChange, onSuccess }: AuthSheetProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signInWithPhone, signUpWithPhone, isLoading } = useAuth();
  const { t } = useLanguage();
  
  // Dynamic validation schemas using translations
  const iraqiPhoneSchema = z.string()
    .min(9, t('phoneValidationMin'))
    .max(15, t('phoneValidationMax'))
    .regex(/^(964|07|7|0)?[7][0-9]{8,9}$/, t('phoneValidationInvalid'));
  const passwordSchema = z.string().min(6, t('passwordValidation'));
  
  const [activeTab, setActiveTab] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [loginData, setLoginData] = useState({ phone: '', password: '' });
  const [signupData, setSignupData] = useState({ 
    phone: '', 
    confirmPhone: '', 
    password: '', 
    fullName: '' 
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user && !isLoading) {
      onOpenChange(false);
      onSuccess?.();
    }
  }, [user, isLoading]);

  const formatPhoneForDisplay = (phone: string) => {
    return phone.replace(/[^0-9+]/g, '');
  };

  const validateLogin = () => {
    const newErrors: Record<string, string> = {};
    
    const cleanPhone = loginData.phone.replace(/\D/g, '');
    try {
      iraqiPhoneSchema.parse(cleanPhone);
    } catch (e) {
      if (e instanceof z.ZodError) {
        newErrors.loginPhone = e.errors[0].message;
      }
    }
    
    try {
      passwordSchema.parse(loginData.password);
    } catch (e) {
      if (e instanceof z.ZodError) {
        newErrors.loginPassword = e.errors[0].message;
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateSignup = () => {
    const newErrors: Record<string, string> = {};
    
    if (!signupData.fullName.trim()) {
      newErrors.signupName = t('nameRequired');
    }
    
    const cleanPhone = signupData.phone.replace(/\D/g, '');
    try {
      iraqiPhoneSchema.parse(cleanPhone);
    } catch (e) {
      if (e instanceof z.ZodError) {
        newErrors.signupPhone = e.errors[0].message;
      }
    }

    if (signupData.phone !== signupData.confirmPhone) {
      newErrors.signupConfirmPhone = t('phoneMismatch');
    }
    
    try {
      passwordSchema.parse(signupData.password);
    } catch (e) {
      if (e instanceof z.ZodError) {
        newErrors.signupPassword = e.errors[0].message;
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateLogin()) return;
    
    setIsSubmitting(true);
    const { error } = await signInWithPhone(loginData.phone, loginData.password);
    setIsSubmitting(false);
    
    if (error) {
      toast({
        title: t('loginError'),
        description: error.message.includes('Invalid') 
          ? t('invalidCredentials')
          : error.message,
        variant: 'destructive',
      });
    } else {
      toast({ title: t('loginSuccess') });
      onOpenChange(false);
      onSuccess?.();
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSignup()) return;
    
    setIsSubmitting(true);
    const { error } = await signUpWithPhone(
      signupData.phone, 
      signupData.password, 
      signupData.fullName
    );
    setIsSubmitting(false);
    
    if (error) {
      let message = error.message;
      if (error.message.includes('already registered') || error.message.includes('already exists')) {
        message = t('phoneAlreadyRegistered');
      }
      toast({
        title: t('signupError'),
        description: message,
        variant: 'destructive',
      });
    } else {
      toast({ title: t('signupSuccess') });
      onOpenChange(false);
      onSuccess?.();
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange} snapPoints={[1]}>
      <DrawerContent className="max-h-[100vh] h-full rounded-t-[30px]">
        <div className="overflow-y-auto px-4 sm:px-6 pb-6 sm:pb-8">
          {/* Header */}
          <DrawerHeader className="text-center pb-2">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Cloud size={36} className="text-primary fill-primary/20 floating-cloud" />
              <span className="text-xl sm:text-2xl font-bold">
                Cute <span className="text-primary">Smile</span>
              </span>
            </div>
            <DrawerDescription>
              {t('welcomeToStore')}
            </DrawerDescription>
          </DrawerHeader>
          
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Cloud size={48} className="text-primary animate-pulse" />
            </div>
          ) : (
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid grid-cols-2 w-full mb-4 sm:mb-6" style={{ borderRadius: '20px' }}>
                <TabsTrigger value="login" className="text-sm sm:text-base" style={{ borderRadius: '15px' }}>
                  {t('signIn')}
                </TabsTrigger>
                <TabsTrigger value="signup" className="text-sm sm:text-base" style={{ borderRadius: '15px' }}>
                  {t('newAccount')}
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="login" className="mt-0">
                <form onSubmit={handleLogin} className="space-y-3 sm:space-y-4">
                  <div>
                    <Label htmlFor="login-phone">{t('phone')}</Label>
                    <div className="relative mt-1">
                      <Phone className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <Input
                        id="login-phone"
                        type="tel"
                        value={loginData.phone}
                        onChange={(e) => setLoginData({ 
                          ...loginData, 
                          phone: formatPhoneForDisplay(e.target.value) 
                        })}
                        placeholder="07xxxxxxxxx"
                        className="pr-10"
                        style={{ borderRadius: '15px' }}
                        dir="ltr"
                      />
                    </div>
                    {errors.loginPhone && (
                      <p className="text-sm text-destructive mt-1">{errors.loginPhone}</p>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="login-password">{t('password')}</Label>
                    <div className="relative mt-1">
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                        placeholder="••••••••"
                        className="pr-10 pl-10"
                        style={{ borderRadius: '15px' }}
                        dir="ltr"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {errors.loginPassword && (
                      <p className="text-sm text-destructive mt-1">{errors.loginPassword}</p>
                    )}
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={isSubmitting}
                    style={{ borderRadius: '20px' }}
                  >
                    {isSubmitting ? t('signingIn') : t('signIn')}
                  </Button>
                </form>
              </TabsContent>
              
              <TabsContent value="signup" className="mt-0">
                <form onSubmit={handleSignup} className="space-y-3 sm:space-y-4">
                  <div>
                    <Label htmlFor="signup-name">{t('fullName')}</Label>
                    <div className="relative mt-1">
                      <User className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <Input
                        id="signup-name"
                        type="text"
                        value={signupData.fullName}
                        onChange={(e) => setSignupData({ ...signupData, fullName: e.target.value })}
                        placeholder={t('enterFullName')}
                        className="pr-10"
                        style={{ borderRadius: '15px' }}
                      />
                    </div>
                    {errors.signupName && (
                      <p className="text-sm text-destructive mt-1">{errors.signupName}</p>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="signup-phone">{t('phone')}</Label>
                    <div className="relative mt-1">
                      <Phone className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <Input
                        id="signup-phone"
                        type="tel"
                        value={signupData.phone}
                        onChange={(e) => setSignupData({ 
                          ...signupData, 
                          phone: formatPhoneForDisplay(e.target.value) 
                        })}
                        placeholder="07xxxxxxxxx"
                        className="pr-10"
                        style={{ borderRadius: '15px' }}
                        dir="ltr"
                      />
                    </div>
                    {errors.signupPhone && (
                      <p className="text-sm text-destructive mt-1">{errors.signupPhone}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="signup-confirm-phone">{t('confirmPhoneNumber')}</Label>
                    <div className="relative mt-1">
                      <Phone className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <Input
                        id="signup-confirm-phone"
                        type="tel"
                        value={signupData.confirmPhone}
                        onChange={(e) => setSignupData({ 
                          ...signupData, 
                          confirmPhone: formatPhoneForDisplay(e.target.value) 
                        })}
                        placeholder={t('reenterPhone')}
                        className="pr-10"
                        style={{ borderRadius: '15px' }}
                        dir="ltr"
                      />
                    </div>
                    {errors.signupConfirmPhone && (
                      <p className="text-sm text-destructive mt-1">{errors.signupConfirmPhone}</p>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="signup-password">{t('password')}</Label>
                    <div className="relative mt-1">
                      <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                      <Input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        value={signupData.password}
                        onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                        placeholder={t('minChars')}
                        className="pr-10 pl-10"
                        style={{ borderRadius: '15px' }}
                        dir="ltr"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                    {errors.signupPassword && (
                      <p className="text-sm text-destructive mt-1">{errors.signupPassword}</p>
                    )}
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={isSubmitting}
                    style={{ borderRadius: '20px' }}
                  >
                    {isSubmitting ? t('creatingAccount') : t('signUp')}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default AuthSheet;
