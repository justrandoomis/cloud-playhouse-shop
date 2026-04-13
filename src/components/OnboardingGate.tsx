import { useState, useEffect } from 'react';
import { Instagram, UserCircle, CheckCircle2, ExternalLink, Loader2, Camera } from 'lucide-react';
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
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [profileComplete, setProfileComplete] = useState(false);
  const [followComplete, setFollowComplete] = useState(false);
  const [fullName, setFullName] = useState('');
  const [saving, setSaving] = useState(false);
  const [followOpened, setFollowOpened] = useState(false);

  useEffect(() => {
    if (!user) return;
    checkStatus();
  }, [user]);

  const checkStatus = async () => {
    if (!user) return;
    setLoading(true);

    const [profileRes, followRes] = await Promise.all([
      supabase.from('profiles').select('full_name').eq('user_id', user.id).maybeSingle(),
      supabase.from('instagram_follows').select('id').eq('user_id', user.id).maybeSingle(),
    ]);

    if (profileRes.data?.full_name) {
      setProfileComplete(true);
      setFullName(profileRes.data.full_name);
    }
    if (followRes.data) {
      setFollowComplete(true);
    }
    setLoading(false);
  };

  const handleSaveProfile = async () => {
    if (!user || !fullName.trim()) return;
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName.trim() })
      .eq('user_id', user.id);

    if (!error) {
      setProfileComplete(true);
      toast({ title: 'تم الحفظ ✓' });
    } else {
      toast({ title: 'خطأ', description: 'فشل في حفظ الاسم', variant: 'destructive' });
    }
    setSaving(false);
  };

  const handleConfirmFollow = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from('instagram_follows')
      .insert({ user_id: user.id });

    if (!error) {
      setFollowComplete(true);
      toast({ title: 'شكراً لمتابعتنا! 🎉' });
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={28} className="animate-spin text-primary" />
      </div>
    );
  }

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
          <h2 className="text-xl font-bold text-foreground">أكمل الشروط للدخول</h2>
          <p className="text-sm text-muted-foreground">يرجى إكمال الخطوات التالية للانضمام للدردشة الجماعية</p>
        </div>

        {/* Step 1: Profile */}
        <div className={`p-4 rounded-2xl border transition-all ${profileComplete ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-border bg-card'}`}>
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${profileComplete ? 'bg-emerald-500 text-white' : 'bg-primary/10 text-primary'}`}>
              {profileComplete ? <CheckCircle2 size={18} /> : '1'}
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-foreground">إكمال الملف الشخصي</p>
              <p className="text-xs text-muted-foreground">أدخل اسمك للمتابعة</p>
            </div>
          </div>
          {!profileComplete && (
            <div className="flex gap-2 mt-2">
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="اسمك الكامل"
                className="flex-1"
                style={{ borderRadius: '12px' }}
                maxLength={50}
              />
              <Button
                onClick={handleSaveProfile}
                disabled={!fullName.trim() || saving}
                size="sm"
                style={{ borderRadius: '12px' }}
              >
                {saving ? <Loader2 size={14} className="animate-spin" /> : 'حفظ'}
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
              <p className="text-sm font-bold text-foreground">متابعة حسابنا على انستغرام</p>
              <p className="text-xs text-muted-foreground">تابعنا ثم أكّد المتابعة</p>
            </div>
          </div>
          {!followComplete && profileComplete && (
            <div className="space-y-2 mt-2">
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setFollowOpened(true)}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 text-white font-bold text-sm hover:opacity-90 transition-opacity"
              >
                <Instagram size={18} />
                فتح الانستغرام
                <ExternalLink size={14} />
              </a>
              {followOpened && (
                <Button
                  onClick={handleConfirmFollow}
                  disabled={saving}
                  variant="outline"
                  className="w-full gap-2"
                  style={{ borderRadius: '12px' }}
                >
                  {saving ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={16} />}
                  تمت المتابعة ✓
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
