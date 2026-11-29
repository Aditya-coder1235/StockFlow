import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Bell, ClipboardCheck, PackageCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { getErrorMessage } from "../../services/api";
import * as notificationService from "../../services/notificationService";

const iconFor = (type) => ({
  low_stock: AlertTriangle,
  purchase_order: PackageCheck,
  order_action: ClipboardCheck,
}[type] || Bell);

const timeLabel = (value) => {
  const date = new Date(value);
  return date.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
};

export default function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // Keep the rest of the workspace usable when the notification API is unavailable.
    }
  }, []);

  useEffect(() => {
    load();
    const interval = window.setInterval(load, 60_000);
    return () => window.clearInterval(interval);
  }, [load]);

  const markAllRead = async () => {
    setLoading(true);
    try {
      await notificationService.markAllNotificationsRead();
      const now = new Date().toISOString();
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || now })));
      setUnreadCount(0);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally { setLoading(false); }
  };

  const followNotification = async (notification) => {
    if (!notification.readAt) {
      setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, readAt: new Date().toISOString() } : item));
      setUnreadCount((count) => Math.max(count - 1, 0));
      notificationService.markNotificationRead(notification._id).catch(() => load());
    }
    setOpen(false);
    navigate(notification.href);
  };

  return <div className="relative">
    <button
      type="button"
      aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
      aria-expanded={open}
      onClick={() => { setOpen((value) => !value); if (!open) load(); }}
      className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-white hover:text-indigo-700"
    >
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unreadCount > 99 ? "99+" : unreadCount}</span>}
    </button>

    {open && <>
      <button type="button" aria-label="Close notifications" className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
      <section aria-label="Notifications" className="absolute right-0 z-50 mt-2 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div><h2 className="text-sm font-bold text-slate-900">Notifications</h2><p className="mt-0.5 text-[11px] text-slate-500">{unreadCount} unread alert(s)</p></div>
          <button type="button" onClick={markAllRead} disabled={!unreadCount || loading} className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 disabled:cursor-default disabled:text-slate-400">Mark all read</button>
        </div>
        <div className="max-h-[min(70vh,32rem)] overflow-y-auto">
          {notifications.length === 0 ? <div className="px-5 py-10 text-center"><Bell className="mx-auto mb-2 h-6 w-6 text-slate-300" /><p className="text-sm font-semibold text-slate-700">You’re all caught up</p><p className="mt-1 text-xs text-slate-500">Low stock, purchase-order, and order alerts will appear here.</p></div> : notifications.map((notification) => {
            const Icon = iconFor(notification.type);
            return <button key={notification._id} type="button" onClick={() => followNotification(notification)} className={`flex w-full gap-3 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${notification.readAt ? "" : "bg-indigo-50/40"}`}>
              <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${notification.severity === "critical" ? "bg-rose-100 text-rose-700" : notification.severity === "warning" ? "bg-amber-100 text-amber-700" : "bg-indigo-100 text-indigo-700"}`}><Icon className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1"><span className="flex items-start justify-between gap-2"><span className={`text-xs ${notification.readAt ? "font-semibold text-slate-800" : "font-bold text-slate-900"}`}>{notification.title}</span>{!notification.readAt && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-indigo-600" />}</span><span className="mt-1 block text-xs leading-5 text-slate-600">{notification.message}</span><span className="mt-1.5 block text-[10px] text-slate-400">{timeLabel(notification.updatedAt)}</span></span>
            </button>;
          })}
        </div>
      </section>
    </>}
  </div>;
}
