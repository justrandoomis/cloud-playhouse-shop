import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cloud, Phone, Lock, User, Eye, EyeOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { z } from 'zod';

const phoneSchema = z.string()
  .min(10, 'رقم الهاتف يجب أن يكون 10 أرقام على الأقل')
  .max(15, 'رقم الهاتف طويل جداً')
  .regex(/^[0-9+]+$/, 'رقم الهاتف يجب أن يحتوي على أرقام فقط');
const passwordSchema = z.string().min(6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل');

interface AuthSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const AuthSheet = ({ open, onOpenChange, onSuccess }: AuthSheetProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, signInWithPhone, signUpWithPhone, isLoading } = useAuth();
  
  const [activeTab, setActiveTab] = useState('login');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isTabSwitching, setIsTabSwitching] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('left');
  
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
      handleClose();
      onSuccess?.();
    }
  }, [user, isLoading]);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onOpenChange(false);
      setIsClosing(false);
    }, 300);
  };

  const formatPhoneForDisplay = (phone: string) => {
    return phone.replace(/[^0-9+]/g, '');
  };

  const validateLogin = () => {
    const newErrors: Record<string, string> = {};
    
    try {
      phoneSchema.parse(loginData.phone);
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
      newErrors.signupName = 'الاسم مطلوب';
    }
    
    try {
      phoneSchema.parse(signupData.phone);
    } catch (e) {
      if (e instanceof z.ZodError) {
        newErrors.signupPhone = e.errors[0].message;
      }
    }

    if (signupData.phone !== signupData.confirmPhone) {
      newErrors.signupConfirmPhone = 'رقم الهاتف غير متطابق';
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
        title: 'خطأ في تسجيل الدخول',
        description: error.message.includes('Invalid') 
          ? 'رقم الهاتف أو كلمة المرور غير صحيحة'
          : error.message,
        variant: 'destructive',
      });
    } else {
      toast({ title: 'تم تسجيل الدخول بنجاح!' });
      handleClose();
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
        message = 'هذا الرقم مسجل بالفعل';
      }
      toast({
        title: 'خطأ في إنشاء الحساب',
        description: message,
        variant: 'destructive',
      });
    } else {
      toast({ title: 'تم إنشاء الحساب بنجاح!' });
      handleClose();
      onSuccess?.();
    }
  };

  if (!open) return null;

  return (
    <>
      {/* Overlay */}
      <div 
        className={`fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm transition-opacity duration-300 ${
          isClosing ? 'opacity-0' : 'opacity-100'
        }`}
        onClick={handleClose}
        style={{ animation: isClosing ? 'none' : 'fadeIn 0.3s ease-out' }}
      />
      
      {/* Sheet Container */}
      <div 
        className={`fixed inset-x-0 bottom-0 z-[101] flex flex-col items-center transition-transform duration-300 ease-out ${
          isClosing ? 'translate-y-full' : 'translate-y-0'
        }`}
        style={{ 
          animation: isClosing ? 'none' : 'slideUp 0.4s cubic-bezier(0.32, 0.72, 0, 1)',
          maxHeight: '90vh'
        }}
      >
        {/* Drag Handle - Outside the card */}
        <div 
          className="flex justify-center py-3 cursor-pointer w-full"
          onClick={handleClose}
        >
          <div className="w-12 h-1.5 rounded-full bg-white/40" />
        </div>
        
        {/* Content Card */}
        <div 
          className="bg-card w-full rounded-t-[30px] overflow-hidden flex flex-col"
          style={{
            boxShadow: '0 -10px 40px -10px hsl(var(--cloud-shadow) / 0.4)',
            maxHeight: 'calc(90vh - 40px)'
          }}
        >
          {/* Scrollable Content */}
          <div className="overflow-y-auto flex-1 px-4 sm:px-6 pb-6 sm:pb-8 pt-4 relative">
            {/* Close Button */}
            <button
              onClick={handleClose}
              className="absolute left-3 top-3 p-2 rounded-full bg-muted/50 hover:bg-muted transition-colors z-10"
            >
              <X size={18} className="text-muted-foreground" />
            </button>
            
            {/* Header */}
            <div className="text-center mb-4 sm:mb-6 pt-2">
              <div className="flex items-center justify-center gap-2 mb-3">
                <Cloud size={40} className="text-primary fill-primary/20 floating-cloud" />
                <span className="text-2xl font-bold">
                  سحابة <span className="text-primary">الألعاب</span>
                </span>
              </div>
              <p className="text-muted-foreground">
                مرحباً بك في متجرنا
              </p>
            </div>
            
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Cloud size={48} className="text-primary animate-pulse" />
              </div>
            ) : (
              <Tabs value={activeTab} onValueChange={(value) => {
                setSlideDirection(value === 'signup' ? 'left' : 'right');
                setIsTabSwitching(true);
                setTimeout(() => {
                  setActiveTab(value);
                  setIsTabSwitching(false);
                }, 150);
              }}>
                <TabsList className="grid grid-cols-2 w-full mb-4 sm:mb-6" style={{ borderRadius: '20px' }}>
                  <TabsTrigger value="login" className="text-sm sm:text-base" style={{ borderRadius: '15px' }}>تسجيل الدخول</TabsTrigger>
                  <TabsTrigger value="signup" className="text-sm sm:text-base" style={{ borderRadius: '15px' }}>حساب جديد</TabsTrigger>
                </TabsList>
                
                <div className="relative overflow-hidden">
                  <TabsContent 
                    value="login" 
                    className={`transition-all duration-300 ease-out ${
                      isTabSwitching && activeTab === 'login'
                        ? 'opacity-0 translate-x-10'
                        : activeTab === 'login'
                        ? 'opacity-100 translate-x-0'
                        : ''
                    }`}
                    style={{ animationFillMode: 'forwards' }}
                  >
                  <form onSubmit={handleLogin} className="space-y-3 sm:space-y-4">
                    <div>
                      <Label htmlFor="login-phone">رقم الهاتف</Label>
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
                      <Label htmlFor="login-password">كلمة المرور</Label>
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
                      {isSubmitting ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول'}
                    </Button>
                  </form>
                  </TabsContent>
                
                  <TabsContent 
                    value="signup"
                    className={`transition-all duration-300 ease-out ${
                      isTabSwitching && activeTab === 'signup'
                        ? 'opacity-0 -translate-x-10'
                        : activeTab === 'signup'
                        ? 'opacity-100 translate-x-0'
                        : ''
                    }`}
                    style={{ animationFillMode: 'forwards' }}
                  >
                  <form onSubmit={handleSignup} className="space-y-3 sm:space-y-4">
                    <div>
                      <Label htmlFor="signup-name">الاسم الكامل</Label>
                      <div className="relative mt-1">
                        <User className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <Input
                          id="signup-name"
                          type="text"
                          value={signupData.fullName}
                          onChange={(e) => setSignupData({ ...signupData, fullName: e.target.value })}
                          placeholder="أدخل اسمك الكامل"
                          className="pr-10"
                          style={{ borderRadius: '15px' }}
                        />
                      </div>
                      {errors.signupName && (
                        <p className="text-sm text-destructive mt-1">{errors.signupName}</p>
                      )}
                    </div>
                    
                    <div>
                      <Label htmlFor="signup-phone">رقم الهاتف</Label>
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
                      <Label htmlFor="signup-confirm-phone">تأكيد رقم الهاتف</Label>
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
                          placeholder="أعد إدخال رقم الهاتف"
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
                      <Label htmlFor="signup-password">كلمة المرور</Label>
                      <div className="relative mt-1">
                        <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <Input
                          id="signup-password"
                          type={showPassword ? 'text' : 'password'}
                          value={signupData.password}
                          onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                          placeholder="6 أحرف على الأقل"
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
                      {isSubmitting ? 'جاري إنشاء الحساب...' : 'إنشاء حساب'}
                    </Button>
                  </form>
                  </TabsContent>
                </div>
              </Tabs>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default AuthSheet;
