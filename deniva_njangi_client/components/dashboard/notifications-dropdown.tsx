'use client';

import { useState } from 'react';
import {
  Bell,
  Check,
  X,
  CreditCard,
  Users,
  Wallet,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import {
  Notification,
  useNotifications,
} from '@/contexts/notification-context';

const NotificationIcon = ({ type }: { type: Notification['type'] }) => {
  const icons = {
    contribution: <CreditCard className="h-4 w-4" />,
    member: <Users className="h-4 w-4" />,
    payout: <Wallet className="h-4 w-4" />,
    alert: <AlertCircle className="h-4 w-4" />,
  };

  const colors = {
    contribution:
      'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400',
    member: 'bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400',
    payout:
      'bg-purple-100 text-purple-600 dark:bg-purple-900/50 dark:text-purple-400',
    alert: 'bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400',
  };

  return (
    <div
      className={cn(
        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
        colors[type],
      )}
    >
      {icons[type]}
    </div>
  );
};

export function NotificationsDropdown() {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
  } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-9 w-9 rounded-full"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="bg-primary absolute -top-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-[380px] overflow-hidden rounded-xl p-0"
        sideOffset={8}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div>
            <h3 className="font-semibold">Notifications</h3>
            {unreadCount > 0 && (
              <p className="text-muted-foreground text-xs">
                {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
              </p>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-primary hover:text-primary/80 h-8 px-2 text-xs"
              onClick={markAllAsRead}
            >
              <Check className="mr-1 h-3 w-3" />
              Mark all read
            </Button>
          )}
        </div>

        {/* Notifications List */}
        <div className="max-h-[400px] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Bell className="text-muted-foreground/50 mb-3 h-12 w-12" />
              <p className="text-muted-foreground text-sm">
                No notifications yet
              </p>
            </div>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                className={cn(
                  'group hover:bg-muted/50 relative flex gap-3 px-4 py-3 transition-colors',
                  !notification.read && 'bg-primary/5',
                )}
              >
                <NotificationIcon type={notification.type} />
                <div
                  className="min-w-0 flex-1 cursor-pointer"
                  onClick={() => markAsRead(notification.id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={cn(
                        'truncate text-sm',
                        !notification.read ? 'font-semibold' : 'font-medium',
                      )}
                    >
                      {notification.title}
                    </p>
                    <span className="text-muted-foreground shrink-0 text-[10px]">
                      {notification.time}
                    </span>
                  </div>
                  <p className="text-muted-foreground mt-0.5 line-clamp-2 text-xs">
                    {notification.message}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                  onClick={() => removeNotification(notification.id)}
                >
                  <X className="h-3 w-3" />
                </Button>
                {!notification.read && (
                  <div className="bg-primary absolute top-1/2 left-1 h-2 w-2 -translate-y-1/2 rounded-full" />
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="border-t px-4 py-2">
            <Button
              variant="ghost"
              className="text-primary hover:text-primary/80 h-8 w-full text-xs font-medium"
              onClick={() => setIsOpen(false)}
            >
              View all notifications
            </Button>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
