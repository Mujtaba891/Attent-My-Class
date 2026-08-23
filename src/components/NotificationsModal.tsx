import React from 'react';
import { X, Bell, CheckCircle2, Clock, ShieldAlert, Sparkles, Check } from 'lucide-react';
import { NotificationItem } from '../types';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllAsRead: () => void;
}

export const NotificationsModal: React.FC<NotificationsModalProps> = ({
  isOpen,
  onClose,
  notifications,
  onMarkAllAsRead
}) => {
  if (!isOpen) return null;

  const handleMarkAsRead = async (notifId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), {
        isRead: true
      });
    } catch (err) {
      console.warn('Mark notif read error:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Geology Class Alerts</h2>
              <p className="text-xs text-slate-400">Classroom sessions & department announcements</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action bar */}
        {notifications.length > 0 && (
          <div className="flex justify-end">
            <button
              onClick={onMarkAllAsRead}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark all as read</span>
            </button>
          </div>
        )}

        {/* Notifications List */}
        <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs bg-slate-950/60 rounded-xl border border-slate-800">
              <Bell className="w-6 h-6 mx-auto mb-2 text-slate-600" />
              <p>No new notifications at this time.</p>
            </div>
          ) : (
            notifications.map(notif => (
              <div
                key={notif.id}
                onClick={() => handleMarkAsRead(notif.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  notif.isRead 
                    ? 'bg-slate-950/60 border-slate-800 text-slate-300' 
                    : 'bg-slate-950 border-emerald-500/40 text-slate-100 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {notif.type === 'ATTENDANCE' && <Clock className="w-4 h-4 text-emerald-400 shrink-0" />}
                    {notif.type === 'CORRECTION' && <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />}
                    {notif.type === 'SECURITY' && <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />}
                    {notif.type === 'ANNOUNCEMENT' && <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />}
                    <h3 className="text-xs font-bold text-white">{notif.title}</h3>
                  </div>
                  {!notif.isRead && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 mt-1" />
                  )}
                </div>

                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed pl-6">
                  {notif.message}
                </p>

                <p className="text-[10px] text-slate-400 mt-2 pl-6">
                  {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(notif.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="pt-2 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
