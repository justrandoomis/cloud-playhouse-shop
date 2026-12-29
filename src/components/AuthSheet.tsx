import { useEffect, useState } from 'react';
import { Cloud, Phone, Lock, User, Eye, EyeOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { formatPhoneInput, isIraqiMobile, normalizeIraqiPhone } from '@/lib/accountPhone';

interface AuthSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AuthForm = ({ signup }: { signup: boolean }) => {
  const { toast } = useToast();
  const { signInWithPhone, signUpWithPhone } = useAuth();
  const { t } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const prefix = signup ? 'signup' : 'login';

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get('name') ?? '').trim();
    const phone = String(values.get('phone') ?? '');
    const confirmation = String(values.get('confirm-phone') ?? '');
    const password = String(values.get('password') ?? '');
    const invalid: Record<string, string> = {};

    if (signup && !name) invalid.name = 'nameRequired';
    // Keep older accounts with nonstandard number lengths accessible.
    if (signup ? !isIraqiMobile(phone) : !/^7\d{8,10}$/.test(normalizeIraqiPhone(phone))) {
      invalid.phone = 'phoneValidationInvalid';
    }
    if (signup && (!isIraqiMobile(confirmation) || normalizeIraqiPhone(phone) !== normalizeIraqiPhone(confirmation))) {
      invalid['confirm-phone'] = 'phoneMismatch';
    }
    if (password.length < 6) invalid.password = 'passwordValidation';
    setErrors(invalid);
    const firstError = Object.keys(invalid)[0];
    if (firstError) {
      form.querySelector<HTMLInputElement>(`[name="${firstError}"]`)?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const result = signup
        ? await signUpWithPhone(phone, password, name)
        : await signInWithPhone(phone, password);

      if (result.error) {
        const message = result.error.message;
        const knownError = signup && /already (registered|exists)/i.test(message)
          ? 'phoneAlreadyRegistered'
          : !signup && /invalid login credentials/i.test(message)
            ? 'invalidCredentials'
            : 'accountRequestFailed';
        setErrors({ form: knownError });
      } else if ('signedIn' in result && !result.signedIn) {
        setErrors({ form: 'signupIncomplete' });
      } else {
        toast({ title: t(signup ? 'signupSuccess' : 'loginSuccess') });
      }
    } catch {
      setErrors({ form: 'accountRequestFailed' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const field = (key: 'name' | 'phone' | 'confirm-phone' | 'password', label: string, placeholder: string) => {
    const id = `${prefix}-${key}`;
    const isPassword = key === 'password';
    const isPhone = key === 'phone' || key === 'confirm-phone';
    const Icon = isPassword ? Lock : isPhone ? Phone : User;
    const autocomplete = {
      name: 'name',
      phone: 'username',
      'confirm-phone': 'off',
      password: signup ? 'new-password' : 'current-password',
    };

    return (
      <div>
        <Label htmlFor={id}>{t(label)}</Label>
        <div className="relative mt-1">
          <Icon className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input
            id={id}
            name={key}
            dir={key === 'name' ? 'auto' : 'ltr'}
            type={isPassword && !showPassword ? 'password' : isPhone ? 'tel' : 'text'}
            autoComplete={autocomplete[key]}
            maxLength={key === 'name' ? 50 : undefined}
            aria-invalid={!!errors[key]}
            aria-describedby={errors[key] ? `${id}-error` : undefined}
            onChange={event => {
              if (isPhone) event.target.value = formatPhoneInput(event.target.value);
              if (errors[key] || errors.form) setErrors({ ...errors, [key]: '', form: '' });
            }}
            placeholder={placeholder}
            className={isPassword ? 'rounded-2xl px-10' : 'rounded-2xl pr-10'}
            required
          />
          {isPassword && (
            <button
              type="button"
              aria-label={t('showPassword')}
              aria-pressed={showPassword}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute left-0 inset-y-0 w-10 grid place-items-center text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          )}
        </div>
        {errors[key] && (
          <p id={`${id}-error`} role="alert" className="text-sm text-destructive mt-1">{t(errors[key])}</p>
        )}
      </div>
    );
  };

  return (
    <form noValidate onSubmit={submit} aria-busy={isSubmitting} className="space-y-4">
      {signup && field('name', 'fullName', t('enterFullName'))}
      {field('phone', 'phone', '07xxxxxxxxx')}
      {signup && field('confirm-phone', 'confirmPhoneNumber', t('reenterPhone'))}
      {field('password', 'password', signup ? t('minChars') : '••••••••')}
      {errors.form && <p role="alert" className="text-sm text-destructive">{t(errors.form)}</p>}
      <Button type="submit" className="w-full rounded-full" disabled={isSubmitting}>
        {signup ? t(isSubmitting ? 'creatingAccount' : 'signUp') : t(isSubmitting ? 'signingIn' : 'signIn')}
      </Button>
    </form>
  );
};

const AuthSheet = ({ open, onOpenChange }: AuthSheetProps) => {
  const { user, isLoading } = useAuth();
  const { t, dir } = useLanguage();

  useEffect(() => {
    if (open && user) onOpenChange(false);
  }, [open, user, onOpenChange]);

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="mx-auto max-h-[95dvh] max-w-lg rounded-t-[30px]">
        <DrawerClose asChild>
          <Button variant="ghost" size="icon" className="absolute top-3 end-3" aria-label={t('close')}>
            <X size={20} />
          </Button>
        </DrawerClose>
        <div className="overflow-y-auto px-5 sm:px-7 pb-8">
          <DrawerHeader className="sm:text-center">
            <DrawerTitle className="flex items-center justify-center gap-2 text-2xl">
              <Cloud size={36} className="text-primary fill-primary/20 floating-cloud" />
              <span>Cute <span className="text-primary">Smile</span></span>
              <span className="sr-only">{t('signIn')}</span>
            </DrawerTitle>
            <DrawerDescription>{t('welcomeToStore')}</DrawerDescription>
          </DrawerHeader>

          {isLoading ? (
            <div role="status" className="flex items-center justify-center py-12">
              <Cloud size={48} className="text-primary animate-pulse" />
              <span className="sr-only">{t('loading')}</span>
            </div>
          ) : (
            <Tabs defaultValue="login" dir={dir}>
              <TabsList className="grid grid-cols-2 w-full mb-5 rounded-full">
                <TabsTrigger value="login" className="rounded-full">{t('signIn')}</TabsTrigger>
                <TabsTrigger value="signup" className="rounded-full">{t('newAccount')}</TabsTrigger>
              </TabsList>
              <TabsContent value="login"><AuthForm signup={false} /></TabsContent>
              <TabsContent value="signup"><AuthForm signup /></TabsContent>
            </Tabs>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
};

export default AuthSheet;
