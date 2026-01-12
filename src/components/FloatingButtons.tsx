import React from 'react';
import { Music, Pause, Bell, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useMusic } from '@/hooks/useMusic';
import { useLanguage } from '@/context/LanguageContext';
import { useStore } from '@/context/StoreContext';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

const FloatingButtons = () => {
  const { tracks, isPlaying, toggle, currentTrack } = useMusic();
  const { t, language } = useLanguage();
  const { notifications, markNotificationRead, markAllNotificationsRead, getUnreadCount } = useStore();
  const { user } = useAuth();
  const unreadCount = getUnreadCount();

  const dateLocale = language === 'ar' ? ar : enUS;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col gap-3">
      {/* Addresses Button */}
      {user && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Link to="/profile?tab=addresses">
              <Button
                variant="ghost"
                size="icon"
                className="h-12 w-12 shadow-lg bg-card/80 backdrop-blur-md hover:bg-primary/20"
                style={{ borderRadius: '50%' }}
              >
                <MapPin size={20} />
              </Button>
            </Link>
          </TooltipTrigger>
          <TooltipContent side="right" className="bg-card">
            <p>{t('addresses')}</p>
          </TooltipContent>
        </Tooltip>
      )}

      {/* Music Button */}
      {tracks.length > 0 && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggle}
              className={`h-12 w-12 shadow-lg transition-all duration-300 ${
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
      )}

      {/* Notifications Button */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-12 w-12 shadow-lg bg-card/80 backdrop-blur-md hover:bg-primary/20 relative"
            style={{ borderRadius: '50%' }}
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent 
          side="right"
          align="end" 
          className="w-72 max-h-80 overflow-y-auto bg-card"
          style={{ borderRadius: '15px' }}
        >
          <div className="flex items-center justify-between p-2 border-b border-border">
            <span className="font-bold text-sm">{t('notifications')}</span>
            {unreadCount > 0 && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={markAllNotificationsRead}
                className="text-xs h-6 px-2"
              >
                {t('readAll')}
              </Button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="p-4 text-center">
              <Bell size={24} className="text-muted-foreground mx-auto mb-2 opacity-50" />
              <p className="text-muted-foreground text-sm">{t('noNotifications')}</p>
            </div>
          ) : (
            notifications.slice(0, 8).map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                className={`flex flex-col items-start gap-1 p-2 cursor-pointer ${
                  !notification.read ? 'bg-primary/5' : ''
                }`}
                onClick={() => markNotificationRead(notification.id)}
              >
                <p className={`text-sm ${!notification.read ? 'font-bold' : ''}`}>
                  {notification.title}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {notification.message}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDistanceToNow(notification.createdAt, { addSuffix: true, locale: dateLocale })}
                </p>
              </DropdownMenuItem>
            ))
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default FloatingButtons;