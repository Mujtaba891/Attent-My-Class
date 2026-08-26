import React, { useEffect, useState } from 'react';
import { 
  Bell, Clock, Wifi, WifiOff, Calendar, 
  LayoutDashboard, History, FileEdit, User, QrCode, Sparkles 
} from 'lucide-react';
import { UserProfile, NotificationItem, CollegeHoliday } from '../types';

interface NavbarProps {
  userProfile: UserProfile | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  notifications: NotificationItem[];
  onOpenNotifications: () => void;
  onOpenQRScanner: () => void;
  onToggleSidebar?: () => void;
  onOpenHolidaysModal?: () => void;
  todayHoliday?: CollegeHoliday | null;
  isOnline: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  userProfile,
  activeTab,
  setActiveTab,
  notifications,
  onOpenNotifications,
  onOpenQRScanner,
  onToggleSidebar,
  onOpenHolidaysModal,
  todayHoliday,
  isOnline
}) => {
  const [timeString, setTimeString] = useState<string>('');
  const unreadCount = notifications.filter(n => !n.isRead).length;

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'history', label: 'History', icon: History },
    { id: 'requests', label: 'Corrections', icon: FileEdit },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  // Helper to format short section badge
  const shortSection = userProfile?.section
    ? userProfile.section.replace(/section\s*/i, '').trim().toUpperCase()
    : 'A';

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/80 text-white shadow-xl w-full">
      <div className="w-full max-w-[1440px] mx-auto px-2.5 sm:px-4 md:px-6">
        <div className="flex items-center justify-between h-16 sm:h-[68px] gap-1.5 sm:gap-3">
          
          {/* Left Brand & Portal Identification */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div 
              onClick={() => setActiveTab('dashboard')} 
              className="flex items-center gap-2 sm:gap-2.5 cursor-pointer select-none group"
            >
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-slate-900 border border-emerald-500/30 flex items-center justify-center shadow-md p-1 sm:p-1.5 group-hover:border-emerald-500/60 transition-all shrink-0">
                <img 
                  src="/logo-1.png" 
                  alt="Attend My Class" 
                  className="w-full h-full object-contain" 
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="font-extrabold tracking-tight text-white text-xs sm:text-sm md:text-base whitespace-nowrap">
                    Attend My Class
                  </span>
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 rounded-full hidden sm:inline-flex items-center gap-1 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>PORTAL</span>
                    {userProfile?.section && (
                      <span className="text-slate-400 font-mono">• SEC {shortSection}</span>
                    )}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 hidden xl:block font-medium whitespace-nowrap">
                  Official Attendance & Academic System
                </span>
              </div>
            </div>
          </div>

          {/* Center Navigation Bar (Desktop & Tablet) */}
          {userProfile && (
            <nav className="hidden lg:flex items-center bg-slate-900/90 border border-slate-800/90 p-1 rounded-2xl shadow-inner text-xs font-semibold gap-0.5 xl:gap-1 shrink-0">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-tab-${item.id}`}
                    onClick={() => setActiveTab(item.id)}
                    className={`px-2.5 xl:px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-emerald-600 text-white shadow-sm font-bold'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 font-medium'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              {/* Holidays & Academic Calendar Trigger */}
              {onOpenHolidaysModal && (
                <button
                  id="nav-btn-holidays"
                  onClick={onOpenHolidaysModal}
                  className={`px-2.5 xl:px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer border whitespace-nowrap ${
                    todayHoliday
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border-transparent'
                  }`}
                  title="View Academic Holidays & Calendar"
                >
                  <Calendar className={`w-3.5 h-3.5 ${todayHoliday ? 'text-amber-400' : 'text-emerald-400'}`} />
                  <span>Holidays</span>
                  {todayHoliday && (
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                  )}
                </button>
              )}
            </nav>
          )}

          {/* Right Action & Profile Area */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            
            {/* Live Clock & Connection Pill (Only on 2XL wide screens to protect right layout) */}
            <div className="hidden 2xl:flex items-center gap-2 px-2.5 py-1.5 bg-slate-900/80 border border-slate-800/90 rounded-xl text-xs shadow-sm whitespace-nowrap shrink-0">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-mono text-slate-200 font-semibold">{timeString}</span>
              <span className="w-1 h-1 bg-slate-700 rounded-full" />
              {isOnline ? (
                <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                  <Wifi className="w-3 h-3" />
                  <span>Online</span>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-400 font-semibold">
                  <WifiOff className="w-3 h-3" />
                  <span>Offline</span>
                </span>
              )}
            </div>

            {/* Quick Action: Scan QR Button with proper QrCode Icon */}
            {userProfile && (
              <button
                id="header-scan-qr-btn"
                onClick={onOpenQRScanner}
                className="flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-500/20 transition-all cursor-pointer transform active:scale-95 shrink-0 whitespace-nowrap"
                title="Scan QR Code to Mark Attendance"
              >
                <QrCode className="w-4 h-4" />
                <span className="hidden xs:inline sm:inline">Scan QR</span>
              </button>
            )}

            {/* Notification Bell */}
            {userProfile && (
              <button
                id="notifications-bell-btn"
                onClick={onOpenNotifications}
                className="relative p-2 text-slate-300 hover:text-white bg-slate-900/80 hover:bg-slate-800 border border-slate-800/90 rounded-xl transition-colors cursor-pointer shadow-sm shrink-0"
                title="Notifications"
                aria-label="View notifications"
              >
                <Bell className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-slate-950 animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>
            )}

            {/* Student Profile Pill */}
            {userProfile && (
              <div 
                id="header-profile-pill"
                onClick={() => setActiveTab('profile')}
                className="flex items-center gap-2 pl-1.5 pr-2.5 sm:pr-3 py-1 bg-slate-900/90 hover:bg-slate-800 border border-slate-800/90 hover:border-slate-700 rounded-xl cursor-pointer transition-all shadow-sm group shrink-0 max-w-[160px] sm:max-w-[180px]"
                title="View Student Profile"
              >
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-700 overflow-hidden flex items-center justify-center font-bold text-xs text-white shadow-sm ring-1 ring-emerald-400/40 shrink-0">
                  {userProfile.photoUrl ? (
                    <img 
                      src={userProfile.photoUrl} 
                      alt="" 
                      referrerPolicy="no-referrer" 
                      className="w-full h-full object-cover" 
                    />
                  ) : (
                    userProfile.avatarUrl || userProfile.fullName.charAt(0)
                  )}
                </div>
                <div className="hidden sm:block text-left min-w-0 flex-1">
                  <p className="text-xs font-bold text-white leading-tight group-hover:text-emerald-400 transition-colors truncate">
                    {userProfile.fullName.split(' ')[0]}
                  </p>
                  <p className="text-[10px] text-slate-400 leading-tight font-mono truncate">
                    {userProfile.rollNumber || userProfile.institutionalId || `Sec ${shortSection}`}
                  </p>
                </div>
              </div>
            )}

          </div>

        </div>
      </div>
    </header>
  );
};
