import React from 'react';
import { Bell, Cloud, Package, Gift, Info, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useStore } from '@/context/StoreContext';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';
import CloudIcon from './CloudIcon';

const NotificationDropdown = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead, getUnreadCount } = useStore();
  const unreadCount = getUnreadCount();

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'order':
        return <Package size={16} className="text-primary" />;
      case 'promo':
        return <Gift size={16} className="text-success" />;
      default:
        return <Info size={16} className="text-muted-foreground" />;
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative p-0 h-auto w-auto">
          <CloudIcon icon={Bell} size={20} badge={unreadCount} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="w-80 max-h-96 overflow-y-auto bg-card"
        style={{ borderRadius: '20px' }}
      >
        <div className="flex items-center justify-between p-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Cloud size={18} className="text-primary fill-primary/20" />
            <span className="font-bold">الإشعارات</span>
          </div>
          {unreadCount > 0 && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={markAllNotificationsRead}
              className="text-xs h-7"
            >
              <Check size={14} className="ml-1" />
              قراءة الكل
            </Button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="p-6 text-center">
            <Bell size={32} className="text-muted-foreground mx-auto mb-2 opacity-50" />
            <p className="text-muted-foreground text-sm">لا توجد إشعارات</p>
          </div>
        ) : (
          notifications.slice(0, 10).map((notification) => (
            <DropdownMenuItem
              key={notification.id}
              className={`flex items-start gap-3 p-3 cursor-pointer ${
                !notification.read ? 'bg-primary/5' : ''
              }`}
              onClick={() => markNotificationRead(notification.id)}
            >
              <div 
                className="p-2 bg-muted shrink-0"
                style={{ borderRadius: '50%' }}
              >
                {getNotificationIcon(notification.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm ${!notification.read ? 'font-bold' : ''}`}>
                  {notification.title}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {notification.message}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatDistanceToNow(notification.createdAt, { addSuffix: true, locale: ar })}
                </p>
              </div>
              {!notification.read && (
                <div className="w-2 h-2 bg-primary rounded-full shrink-0 mt-2" />
              )}
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default NotificationDropdown;