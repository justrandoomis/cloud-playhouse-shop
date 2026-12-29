import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useAccountProfile } from '@/hooks/useAccountProfile';
import { useLanguage } from '@/context/LanguageContext';
import { Instagram, UserCircle, CheckCircle2, ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

const INSTAGRAM_URL = 'https://www.instagram.com/levonis_iq';

interface OnboardingGateProps {
  children: React.ReactNode;
}

const OnboardingGate = ({ children }: OnboardingGateProps) => {
  const { user, isLoading } = useAuth();
  const { t } = useLanguage();

  if (isLoading) return <p role="status">{t('loading')}</p>;
  if (!user) return <Button asChild><Link to="/auth?redirect=chat">{t('signIn')}</Link></Button>;

  return <ChatSteps key={user.id} userId={user.id}>{children}</ChatSteps>;
};

const ChatSteps = ({ children, userId }: OnboardingGateProps & { userId: string }) => {
  const { t } = useLanguage();
  const { toast } = useToast();
  const { profile, saveName } = useAccountProfile();
  const [fullName, setFullName] = useState('');
  const [followOpened, setFollowOpened] = useState(false);
  const client = useQueryClient();
  const queryKey = ['instagram-follow', userId];
  const follow = useQuery({
    queryKey,
    retry: 1,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase.from('instagram_follows')
        .select('id').eq('user_id', userId).abortSignal(signal).maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  const confirm = useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      const { error } = await supabase.from('instagram_follows').insert({ user_id: userId });
      // A second tab may have confirmed the same account already.
      if (error && error.code !== '23505') throw error;
    },
    onSuccess: async () => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, true);
    },
    onError: () => toast({ title: t('accountRequestFailed'), variant: 'destructive' }),
  });

  if (profile.isError || follow.isError || profile.isPaused || follow.isPaused) {
    return (
      <div className="mx-auto py-12 space-y-4 text-center">
        <p role="alert">{t('accountLoadError')}</p>
        <Button onClick={() => { profile.refetch(); follow.refetch(); }}>{t('retryAccount')}</Button>
      </div>
    );
  }

  if (profile.isPending || follow.isPending) {
    return (
      <div role="status" className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary" />
        <span className="sr-only">{t('loading')}</span>
      </div>
    );
  }

  const profileComplete = !!profile.data?.full_name?.trim();
  const followComplete = follow.data;
  const saving = saveName.isPending || confirm.isPending;

  if (profileComplete && followComplete) {
    return <>{children}</>;
  }

  return (
    <div className="flex-1 flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
            <UserCircle size={36} className="text-primary" />
          </div>
          <h2 className="text-xl font-bold text-foreground">{t('joinChat')}</h2>
          <p className="text-sm text-muted-foreground">{t('joinChatSteps')}</p>
        </div>

        {/* Step 1: Profile */}
        <div className={`p-4 rounded-2xl border transition-all ${profileComplete ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-border bg-card'}`}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${profileComplete ? 'bg-emerald-500 text-white' : 'bg-primary/10 text-primary'}`}>
              {profileComplete ? <CheckCircle2 size={18} /> : '1'}
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-foreground">{t('personalInfo')}</p>
              <p className="text-xs text-muted-foreground">{t('enterFullName')}</p>
            </div>
          </div>
          {!profileComplete && (
            <div className="flex gap-2 mt-2">
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-label={t('fullName')}
                placeholder={t('fullName')}
                autoComplete="name"
                disabled={saving}
                className="flex-1"
                style={{ borderRadius: '12px' }}
                maxLength={50}
              />
              <Button
                onClick={() => saveName.mutate(fullName)}
                disabled={!fullName.trim() || saving}
                size="sm"
                style={{ borderRadius: '12px' }}
              >
                {t(saving ? 'saving' : 'save')}
              </Button>
            </div>
          )}
        </div>

        {/* Step 2: Instagram */}
        <div className={`p-4 rounded-2xl border transition-all ${followComplete ? 'border-emerald-500/40 bg-emerald-500/5' : profileComplete ? 'border-border bg-card' : 'border-border/50 bg-muted/30 opacity-60'}`}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${followComplete ? 'bg-emerald-500 text-white' : 'bg-primary/10 text-primary'}`}>
              {followComplete ? <CheckCircle2 size={18} /> : '2'}
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-foreground">{t('followInstagram')}</p>
            </div>
          </div>
          {!followComplete && profileComplete && (
            <div className="space-y-2 mt-2">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setFollowOpened(true)}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-800 via-pink-800 to-orange-800 text-white font-bold text-sm hover:opacity-90 transition-opacity"
              >
                <Instagram size={18} />
                {t('openInstagram')}
                <ExternalLink size={14} />
              </a>
              {followOpened && (
                <Button
                  onClick={() => confirm.mutate()}
                  disabled={saving}
                  variant="outline"
                  className="w-full gap-2"
                  style={{ borderRadius: '12px' }}
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  {t('followConfirmed')}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OnboardingGate;
