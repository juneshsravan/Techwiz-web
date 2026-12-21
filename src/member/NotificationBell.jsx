import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, BadgeCheck, Bell, CalendarDays, CheckCheck } from 'lucide-react';
import { supabase } from './supabaseClient';
import { useMember } from './MemberContext';
import { timeAgo, useClickOutside } from './utils';

const TYPE_ICONS = {
  membership: BadgeCheck,
  certificate: Award,
  event: CalendarDays,
};

export default function NotificationBell() {
  const { user } = useMember();
  const userId = user?.id;
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useClickOutside(ref, () => setOpen(false));

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;

    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(15)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.warn('Notifications unavailable:', error.message);
          return;
        }
        setItems(data ?? []);
      });

    // Live updates: new notifications appear without refreshing
    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => setItems((prev) => [payload.new, ...prev].slice(0, 15)),
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const unreadCount = items.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    if (unreadCount === 0) return;
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    if (error) console.warn('Could not mark notifications read:', error.message);
  };

  const openNotification = async (notification) => {
    setOpen(false);
    if (!notification.is_read) {
      setItems((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n)),
      );
      await supabase.from('notifications').update({ is_read: true }).eq('id', notification.id);
    }
    if (notification.link) navigate(notification.link);
  };

  return (
    <div className="tw-bell" ref={ref}>
      <button
        type="button"
        className="tw-icon-btn"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
      >
        <Bell size={21} />
        {unreadCount > 0 && (
          <span className="tw-bell-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="tw-dropdown tw-dropdown-right tw-notif-panel">
          <div className="tw-notif-head">
            <strong>Notifications</strong>
            <button
              type="button"
              className="tw-text-btn"
              onClick={markAllRead}
              disabled={unreadCount === 0}
            >
              <CheckCheck size={15} /> Mark all read
            </button>
          </div>

          {items.length === 0 ? (
            <p className="tw-notif-empty">You're all caught up.</p>
          ) : (
            <ul className="tw-notif-list">
              {items.map((n) => {
                const Icon = TYPE_ICONS[n.type] ?? Bell;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      className={`tw-notif-item ${n.is_read ? '' : 'is-unread'}`}
                      onClick={() => openNotification(n)}
                    >
                      <span className={`tw-notif-icon tw-notif-${n.type}`}>
                        <Icon size={16} />
                      </span>
                      <span className="tw-notif-text">
                        <strong>{n.title}</strong>
                        {n.body && <span>{n.body}</span>}
                        <time>{timeAgo(n.created_at)}</time>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
