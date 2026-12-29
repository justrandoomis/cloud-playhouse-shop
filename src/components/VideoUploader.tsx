import { useState, useRef } from 'react';
import { Upload, X, Loader2, Film } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface VideoUploaderProps {
  value: string;
  onChange: (url: string) => void;
}

const VideoUploader = ({ value, onChange }: VideoUploaderProps) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const isDirectVideo = value && (value.includes('.mp4') || value.includes('.webm') || value.includes('.mov') || value.includes('/videos/'));

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      toast({ title: 'يرجى اختيار ملف فيديو', variant: 'destructive' });
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      toast({ title: 'حجم الفيديو يجب أن لا يتجاوز 50 ميغابايت', variant: 'destructive' });
      return;
    }

    setUploading(true);
    setProgress(10);

    try {
      const ext = file.name.split('.').pop() || 'mp4';
      const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

      setProgress(30);

      const { data, error } = await supabase.storage
        .from('videos')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) throw error;

      setProgress(80);

      const { data: urlData } = supabase.storage
        .from('videos')
        .getPublicUrl(data.path);

      setProgress(100);
      onChange(urlData.publicUrl);
      toast({ title: 'تم رفع الفيديو بنجاح ✅' });
    } catch (err) {
      console.error('Video upload error:', err);
      toast({ title: 'فشل رفع الفيديو', description: err instanceof Error ? err.message : undefined, variant: 'destructive' });
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = () => {
    onChange('');
  };

  return (
    <div className="space-y-2">
      {isDirectVideo && value ? (
        <div className="relative rounded-xl overflow-hidden border border-border bg-black" style={{ aspectRatio: '16/9' }}>
          <video src={value} className="w-full h-full object-contain" controls muted playsInline />
          <Button
            variant="destructive"
            size="icon"
            className="absolute top-2 right-2 h-7 w-7 rounded-full"
            onClick={handleRemove}
          >
            <X size={14} />
          </Button>
        </div>
      ) : (
        <div
          onClick={() => !uploading && fileInputRef.current?.click()}
          className="border-2 border-dashed border-border rounded-xl p-6 flex flex-col items-center gap-3 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all"
        >
          {uploading ? (
            <>
              <Loader2 size={32} className="text-primary animate-spin" />
              <p className="text-sm text-muted-foreground">جاري رفع الفيديو... {progress}%</p>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
            </>
          ) : (
            <>
              <Film size={32} className="text-muted-foreground" />
              <p className="text-sm text-muted-foreground">اضغط لرفع فيديو (MP4, WebM - حد 50MB)</p>
            </>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/webm,video/quicktime"
        className="hidden"
        onChange={handleUpload}
      />
    </div>
  );
};

export default VideoUploader;
