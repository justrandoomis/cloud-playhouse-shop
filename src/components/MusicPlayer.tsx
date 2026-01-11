import React from 'react';
import { Music, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMusic } from '@/hooks/useMusic';
import { useLanguage } from '@/context/LanguageContext';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const MusicPlayer = () => {
  const { tracks, isPlaying, toggle, currentTrack } = useMusic();
  const { t } = useLanguage();

  // Don't render if no tracks available
  if (tracks.length === 0) return null;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          className={`fixed bottom-24 left-4 z-50 h-12 w-12 shadow-lg transition-all duration-300 ${
            isPlaying 
              ? 'bg-primary text-primary-foreground animate-pulse' 
              : 'bg-card/80 backdrop-blur-md hover:bg-primary/20'
          }`}
          style={{ borderRadius: '50%' }}
        >
          {isPlaying ? (
            <Pause size={20} />
          ) : (
            <Music size={20} />
          )}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right" className="bg-card">
        <p>{isPlaying ? t('pauseMusic') : t('playMusic')}</p>
        {currentTrack && <p className="text-xs text-muted-foreground">{currentTrack.title}</p>}
      </TooltipContent>
    </Tooltip>
  );
};

export default MusicPlayer;