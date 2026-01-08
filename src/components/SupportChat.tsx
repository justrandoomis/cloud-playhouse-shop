import React, { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, Cloud, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useSupportMessages } from '@/hooks/useSupportMessages';
import { supabase } from '@/integrations/supabase/client';

const SupportChat = () => {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [userName, setUserName] = useState('');
  const [userPhone, setUserPhone] = useState('');
  const [showUserForm, setShowUserForm] = useState(true);
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { messages, sendMessage, loading } = useSupportMessages(userId);

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
        setShowUserForm(false);
      }
    };
    checkUser();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) {
      toast({ title: 'يرجى إدخال اسمك', variant: 'destructive' });
      return;
    }
    setShowUserForm(false);
  };

  const handleSend = async () => {
    if (!message.trim()) return;

    const result = await sendMessage(message, userName, userPhone);
    if (result.success) {
      setMessage('');
    }
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 left-6 z-40 flex items-center justify-center bg-primary text-primary-foreground shadow-lg hover:scale-105 transition-transform duration-200"
          style={{
            width: 56,
            height: 48,
            borderRadius: '70% 60% 70% 60% / 60% 70% 50% 60%',
            boxShadow: '0 8px 30px -10px hsl(var(--primary) / 0.5)',
          }}
          aria-label="فتح الدعم"
        >
          <MessageCircle size={22} />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          className="fixed bottom-6 left-6 z-40 w-80 sm:w-96 bg-card border border-border shadow-2xl animate-scale-in overflow-hidden"
          style={{
            borderRadius: '30px 30px 10px 30px',
            maxHeight: 'calc(100vh - 100px)',
          }}
        >
          {/* Header */}
          <div 
            className="bg-primary text-primary-foreground p-4 flex items-center justify-between"
            style={{
              borderRadius: '30px 30px 0 0',
            }}
          >
            <div className="flex items-center gap-3">
              <div 
                className="bg-primary-foreground/20 p-2"
                style={{ borderRadius: '50%' }}
              >
                <Cloud size={20} />
              </div>
              <div>
                <h3 className="font-bold">دعم Cute Smile</h3>
                <p className="text-xs opacity-80">نحن هنا لمساعدتك</p>
              </div>
            </div>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setIsOpen(false)}
              className="text-primary-foreground hover:bg-primary-foreground/20"
            >
              <X size={20} />
            </Button>
          </div>

          {/* User Form or Messages */}
          {showUserForm ? (
            <div className="p-4 space-y-4">
              <div className="text-center mb-4">
                <User size={40} className="mx-auto text-primary mb-2" />
                <p className="text-sm text-muted-foreground">
                  أخبرنا عن نفسك لنتمكن من مساعدتك
                </p>
              </div>
              <form onSubmit={handleUserSubmit} className="space-y-3">
                <Input
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="اسمك *"
                  style={{ borderRadius: '15px' }}
                />
                <Input
                  value={userPhone}
                  onChange={(e) => setUserPhone(e.target.value)}
                  placeholder="رقم الهاتف (اختياري)"
                  dir="ltr"
                  style={{ borderRadius: '15px' }}
                />
                <Button 
                  type="submit" 
                  className="w-full"
                  style={{ borderRadius: '15px' }}
                >
                  ابدأ المحادثة
                </Button>
              </form>
            </div>
          ) : (
            <>
              {/* Messages */}
              <div 
                className="p-4 space-y-3 overflow-y-auto bg-gradient-to-b from-primary/5 to-transparent"
                style={{ height: 300 }}
              >
                {messages.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    <Cloud size={40} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">مرحباً {userName}! كيف يمكننا مساعدتك؟</p>
                  </div>
                )}
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.isFromAdmin ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 ${
                        msg.isFromAdmin
                          ? 'bg-muted'
                          : 'bg-primary text-primary-foreground'
                      }`}
                      style={{
                        borderRadius: msg.isFromAdmin 
                          ? '20px 20px 20px 5px' 
                          : '20px 20px 5px 20px',
                      }}
                    >
                      <p className="text-sm">{msg.message}</p>
                      <p className={`text-[10px] mt-1 ${msg.isFromAdmin ? 'text-muted-foreground' : 'opacity-70'}`}>
                        {msg.createdAt.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-border bg-card">
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="flex gap-2"
                >
                  <Input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="اكتب رسالتك..."
                    className="flex-1"
                    style={{ borderRadius: '20px' }}
                  />
                  <Button 
                    type="submit" 
                    size="icon"
                    disabled={!message.trim()}
                    style={{ 
                      borderRadius: '50%',
                      width: 40,
                      height: 40,
                    }}
                  >
                    <Send size={18} />
                  </Button>
                </form>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

export default SupportChat;
