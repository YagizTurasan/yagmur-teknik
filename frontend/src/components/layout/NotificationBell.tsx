import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useNotifications, useUnreadNotificationCount } from '../../hooks/useNotifications';
import { BellIcon } from '../ui/icons';
import { formatRelative } from '../../lib/format';

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: unreadCount = 0 } = useUnreadNotificationCount();
  const { data } = useNotifications({ limit: 5 });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Bildirimler"
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-text-muted hover:bg-surface-hover hover:text-text"
      >
        <BellIcon className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-card border border-border bg-surface p-2 shadow-soft">
          <div className="flex items-center justify-between px-2 py-1.5">
            <span className="text-sm font-bold text-text">Bildirimler</span>
            <Link
              to="/notifications"
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-accent-600 hover:underline"
            >
              Tümünü gör
            </Link>
          </div>
          <div className="flex flex-col gap-1">
            {!data || data.items.length === 0 ? (
              <p className="px-2 py-4 text-center text-sm text-text-muted">Henüz bildirim yok.</p>
            ) : (
              data.items.map((n) => (
                <div
                  key={n.id}
                  className="flex flex-col gap-0.5 rounded-xl px-2.5 py-2 hover:bg-surface-hover"
                >
                  <div className="flex items-center gap-1.5">
                    {!n.isRead && <span className="h-1.5 w-1.5 rounded-full bg-accent-500" />}
                    <span className="text-sm font-semibold text-text">{n.title}</span>
                  </div>
                  <p className="line-clamp-2 text-xs text-text-muted">{n.body}</p>
                  <span className="text-[11px] text-text-subtle">{formatRelative(n.createdAt)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
