import React, { useState } from 'react';
import { MessageCircle, X, Send, Cloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

const SupportChat = () => {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: 'مرحباً بك في سحابة الألعاب! كيف يمكنني مساعدتك اليوم؟',
      isUser: false,
      timestamp: new Date(),
    },
  ]);

  const handleSend = () => {
    if (!message.trim()) return;

    const userMessage: Message = {
      id: `msg_${Date.now()}`,
      text: message,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setMessage('');

    // Auto reply simulation
    setTimeout(() => {
      const autoReply: Message = {
        id: `msg_${Date.now()}_reply`,
        text: 'شكراً لتواصلك معنا! سيتم الرد على استفسارك في أقرب وقت ممكن. للاستفسارات العاجلة يمكنك الاتصال على: 07XX-XXX-XXXX',
        isUser: false,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, autoReply]);
    }, 1000);
  };

  return (
    <>
      {/* Floating Button - Fixed position, no animation that blocks */}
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
                <h3 className="font-bold">دعم سحابة الألعاب</h3>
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

          {/* Messages */}
          <div 
            className="p-4 space-y-3 overflow-y-auto bg-gradient-to-b from-primary/5 to-transparent"
            style={{ height: 300 }}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 ${
                    msg.isUser
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }`}
                  style={{
                    borderRadius: msg.isUser 
                      ? '20px 20px 5px 20px' 
                      : '20px 20px 20px 5px',
                  }}
                >
                  <p className="text-sm">{msg.text}</p>
                </div>
              </div>
            ))}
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
        </div>
      )}
    </>
  );
};

export default SupportChat;
