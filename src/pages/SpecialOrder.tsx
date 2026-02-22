import { useState } from 'react';
import { Send, ClipboardList, User, Phone, FileText, Link2, CheckCircle, Sparkles, Package } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';

const SpecialOrderPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    description: '',
    referenceLink: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerName.trim() || !formData.customerPhone.trim()) {
      toast({ title: 'يرجى إدخال الاسم ورقم الهاتف', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const { data: genOrderNumber } = await supabase.rpc('generate_special_order_number');

      const { error } = await supabase
        .from('special_orders')
        .insert({
          order_number: genOrderNumber,
          customer_name: formData.customerName,
          customer_phone: formData.customerPhone,
          description: formData.description,
          reference_link: formData.referenceLink,
          status: 'new',
          estimated_value: 0,
          advance_payment: 0,
        });

      if (error) throw error;

      try {
        await supabase.functions.invoke('telegram-notify', {
          body: {
            type: 'special_order',
            orderNumber: genOrderNumber,
            customerName: formData.customerName,
            customerPhone: formData.customerPhone,
            description: formData.description,
            referenceLink: formData.referenceLink,
          },
        });
      } catch (e) {
        console.error('Failed to send telegram notification:', e);
      }

      setOrderNumber(genOrderNumber);
      setSubmitted(true);
    } catch (err: any) {
      console.error('Error submitting special order:', err);
      toast({ title: 'حدث خطأ', description: 'فشل في إرسال الطلب', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSubmitted(false);
    setOrderNumber('');
    setFormData({ customerName: '', customerPhone: '', description: '', referenceLink: '' });
  };

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />

      <main className="relative z-10 container mx-auto px-4 py-6 max-w-lg">
        {/* Hero Section */}
        <div className="text-center mb-6 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-accent/10 mb-4">
            <Package size={32} className="text-accent" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-1">طلب خاص</h1>
          <p className="text-sm text-muted-foreground">
            لم تجد ما تبحث عنه؟ أخبرنا وسنوفره لك!
          </p>
        </div>

        {submitted ? (
          /* Success State */
          <div className="bg-card/80 backdrop-blur-sm rounded-3xl border border-border p-8 text-center animate-scale-in shadow-cloud">
            <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-green-500/10 flex items-center justify-center">
              <CheckCircle size={40} className="text-green-500" />
            </div>
            <h2 className="text-xl font-bold text-foreground mb-2">تم إرسال طلبك بنجاح! 🎉</h2>
            <p className="text-sm text-muted-foreground mb-4">
              سنتواصل معك قريباً لتأكيد الطلب
            </p>
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-2xl px-5 py-3 mb-6">
              <Sparkles size={16} />
              <span className="text-sm font-bold">رقم الطلب: {orderNumber}</span>
            </div>
            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={handleReset} className="rounded-2xl px-6">
                طلب جديد
              </Button>
              <Button onClick={() => navigate('/')} className="rounded-2xl px-6">
                العودة للرئيسية
              </Button>
            </div>
          </div>
        ) : (
          /* Form */
          <div className="bg-card/80 backdrop-blur-sm rounded-3xl border border-border shadow-cloud overflow-hidden animate-scale-in">
            {/* Steps indicator */}
            <div className="px-6 pt-5 pb-3">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <ClipboardList size={14} className="text-primary" />
                <span>املأ البيانات التالية لإرسال طلبك</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="px-6 pb-6 space-y-4">
              {/* Name Field */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <User size={14} className="text-primary" />
                  الاسم الكامل <span className="text-destructive">*</span>
                </label>
                <Input
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  placeholder="أدخل اسمك الكامل"
                  className="rounded-xl h-11 border-border/50 bg-background/50 focus:bg-background transition-colors"
                />
              </div>

              {/* Phone Field */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Phone size={14} className="text-primary" />
                  رقم الهاتف <span className="text-destructive">*</span>
                </label>
                <Input
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                  placeholder="07XX XXX XXXX"
                  dir="ltr"
                  className="rounded-xl h-11 border-border/50 bg-background/50 focus:bg-background transition-colors"
                />
              </div>

              {/* Description Field */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <FileText size={14} className="text-primary" />
                  وصف المنتج المطلوب
                </label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="صف المنتج الذي تبحث عنه بالتفصيل... (اللون، الحجم، النوع)"
                  className="rounded-xl min-h-[110px] border-border/50 bg-background/50 focus:bg-background transition-colors resize-none"
                />
              </div>

              {/* Reference Link Field */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground flex items-center gap-2">
                  <Link2 size={14} className="text-primary" />
                  رابط مرجعي
                  <span className="text-xs text-muted-foreground font-normal">(اختياري)</span>
                </label>
                <Input
                  value={formData.referenceLink}
                  onChange={(e) => setFormData({ ...formData, referenceLink: e.target.value })}
                  placeholder="https://example.com/product"
                  dir="ltr"
                  className="rounded-xl h-11 border-border/50 bg-background/50 focus:bg-background transition-colors"
                />
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full gap-2 rounded-2xl h-12 text-base font-bold shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98] mt-2"
                disabled={loading}
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary-foreground border-t-transparent" />
                ) : (
                  <>
                    <Send size={18} />
                    إرسال الطلب
                  </>
                )}
              </Button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};

export default SpecialOrderPage;
