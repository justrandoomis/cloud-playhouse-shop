import { useState } from 'react';
import { ArrowRight, Send, ClipboardList } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import CloudBackground from '@/components/CloudBackground';
import Header from '@/components/Header';

const SpecialOrderPage = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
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
      const { data: orderNumber } = await supabase.rpc('generate_special_order_number');

      const { error } = await supabase
        .from('special_orders')
        .insert({
          order_number: orderNumber,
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
            orderNumber,
            customerName: formData.customerName,
            customerPhone: formData.customerPhone,
            description: formData.description,
            referenceLink: formData.referenceLink,
          },
        });
      } catch (e) {
        console.error('Failed to send telegram notification:', e);
      }

      toast({ title: 'تم إرسال طلبك الخاص بنجاح!', description: `رقم الطلب: ${orderNumber}` });
      setFormData({ customerName: '', customerPhone: '', description: '', referenceLink: '' });
    } catch (err: any) {
      console.error('Error submitting special order:', err);
      toast({ title: 'حدث خطأ', description: 'فشل في إرسال الطلب', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative">
      <CloudBackground />
      <Header />

      <main className="relative z-10 container mx-auto px-4 py-6 max-w-lg">
        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowRight size={18} />
          <span>طلب خاص</span>
        </button>

        <div className="bg-card rounded-3xl border border-border shadow-cloud overflow-hidden">
          {/* Header */}
          <div className="bg-secondary text-secondary-foreground p-4 flex items-center gap-3" style={{ borderRadius: '24px 24px 0 0' }}>
            <div className="bg-secondary-foreground/20 p-2 rounded-full">
              <ClipboardList size={20} />
            </div>
            <div>
              <h3 className="font-bold">طلب خاص</h3>
              <p className="text-xs opacity-80">اطلب منتج غير متوفر</p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <Label htmlFor="customerName">الاسم *</Label>
              <Input
                id="customerName"
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                placeholder="اسمك الكامل"
                className="mt-1 rounded-2xl"
              />
            </div>

            <div>
              <Label htmlFor="customerPhone">رقم الهاتف *</Label>
              <Input
                id="customerPhone"
                value={formData.customerPhone}
                onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                placeholder="07XX XXX XXXX"
                dir="ltr"
                className="mt-1 rounded-2xl"
              />
            </div>

            <div>
              <Label htmlFor="description">وصف الطلب</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="اكتب تفاصيل ما تريده..."
                className="mt-1 min-h-[100px] rounded-2xl"
              />
            </div>

            <div>
              <Label htmlFor="referenceLink">رابط المنتج (اختياري)</Label>
              <Input
                id="referenceLink"
                value={formData.referenceLink}
                onChange={(e) => setFormData({ ...formData, referenceLink: e.target.value })}
                placeholder="https://..."
                dir="ltr"
                className="mt-1 rounded-2xl"
              />
            </div>

            <Button type="submit" className="w-full gap-2 rounded-2xl h-12 text-base" disabled={loading}>
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground" />
              ) : (
                <Send size={18} />
              )}
              إرسال الطلب
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default SpecialOrderPage;
