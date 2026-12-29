import { useState } from 'react';
import { ClipboardList, X, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const SpecialOrderButton = ({ autoOpen = false, onClose }: { autoOpen?: boolean; onClose?: () => void }) => {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(autoOpen);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    description: '',
    referenceLink: '',
  });

  const validatePhone = (phone: string) => /^(964|0)?7[0-9]{9}$/.test(phone.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const name = formData.customerName.trim().slice(0, 100);
    const phone = formData.customerPhone.trim();
    const description = formData.description.trim().slice(0, 1000);
    const referenceLink = formData.referenceLink.trim().slice(0, 500);

    if (!name || !phone) {
      toast({ title: 'يرجى إدخال الاسم ورقم الهاتف', variant: 'destructive' });
      return;
    }

    if (!validatePhone(phone)) {
      toast({ title: 'رقم الهاتف غير صالح', description: 'يرجى إدخال رقم عراقي صحيح (مثال: 07XX XXX XXXX)', variant: 'destructive' });
      return;
    }

    if (referenceLink && !/^https?:\/\/.+/.test(referenceLink)) {
      toast({ title: 'الرابط غير صالح', description: 'يرجى إدخال رابط يبدأ بـ http:// أو https://', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      // Generate order number
      const { data: orderNumber, error: numberError } = await supabase.rpc('generate_special_order_number');
      if (numberError || !orderNumber) throw numberError ?? new Error('Missing order number');

      const { error } = await supabase
        .from('special_orders')
        .insert({
          order_number: orderNumber,
          customer_name: name,
          customer_phone: phone,
          description: description || null,
          reference_link: referenceLink || null,
          status: 'new',
          estimated_value: 0,
          advance_payment: 0,
        });

      if (error) throw error;

      // Send Telegram notification
      try {
        await supabase.functions.invoke('telegram-notify', {
          body: {
            type: 'special_order',
            orderNumber,
            customerName: name,
            customerPhone: phone,
            description,
            referenceLink,
          },
        });
      } catch (e) {
        console.error('Failed to send telegram notification:', e);
      }

      toast({ title: 'تم إرسال طلبك الخاص بنجاح!', description: `رقم الطلب: ${orderNumber}` });
      setFormData({ customerName: '', customerPhone: '', description: '', referenceLink: '' });
      handleClose();
    } catch (err) {
      console.error('Error submitting special order:', err);
      toast({ title: 'حدث خطأ', description: 'فشل في إرسال الطلب', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    onClose?.();
  };

  return (
    <>
      {/* Floating Button - only show when not opened from bottom nav */}
      {!isOpen && !autoOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 md:bottom-6 right-6 z-40 flex items-center gap-2 bg-secondary text-secondary-foreground shadow-lg hover:scale-105 transition-transform duration-200 px-4 py-3"
          style={{
            borderRadius: '25px',
            boxShadow: '0 8px 30px -10px hsl(var(--secondary) / 0.5)',
          }}
          aria-label="طلب خاص"
        >
          <ClipboardList size={20} />
          <span className="text-sm font-medium">طلب خاص</span>
        </button>
      )}

      {/* Form Window */}
      {isOpen && (
        <div
          className="fixed bottom-20 md:bottom-6 right-6 z-40 w-80 sm:w-96 bg-card border border-border shadow-2xl animate-scale-in overflow-hidden"
          style={{
            borderRadius: '30px 30px 30px 10px',
            maxHeight: 'calc(100vh - 100px)',
          }}
        >
          {/* Header */}
          <div 
            className="bg-secondary text-secondary-foreground p-4 flex items-center justify-between"
            style={{ borderRadius: '30px 30px 0 0' }}
          >
            <div className="flex items-center gap-3">
              <div 
                className="bg-secondary-foreground/20 p-2"
                style={{ borderRadius: '50%' }}
              >
                <ClipboardList size={20} />
              </div>
              <div>
                <h3 className="font-bold">طلب خاص</h3>
                <p className="text-xs opacity-80">اطلب منتج غير متوفر</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={handleClose}
              className="text-secondary-foreground hover:bg-secondary-foreground/20"
            >
              <X size={20} />
            </Button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            <div>
              <Label htmlFor="customerName">الاسم *</Label>
              <Input
                id="customerName"
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value.slice(0, 100) })}
                placeholder="اسمك الكامل"
                maxLength={100}
                style={{ borderRadius: '15px' }}
                className="mt-1"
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
                style={{ borderRadius: '15px' }}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="description">وصف الطلب</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value.slice(0, 1000) })}
                placeholder="اكتب تفاصيل ما تريده..."
                maxLength={1000}
                style={{ borderRadius: '15px' }}
                className="mt-1 min-h-[80px]"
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
                style={{ borderRadius: '15px' }}
                className="mt-1"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full gap-2"
              style={{ borderRadius: '15px' }}
              disabled={loading}
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground" />
              ) : (
                <Send size={18} />
              )}
              إرسال الطلب
            </Button>
          </form>
        </div>
      )}
    </>
  );
};

export default SpecialOrderButton;
