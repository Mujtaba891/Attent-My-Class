import React, { useEffect, useState } from 'react';
import { Compass, Bell, ShieldCheck, Clock, Wifi, WifiOff, Menu, Download } from 'lucide-react';
import { UserProfile, NotificationItem } from '../types';

interface NavbarProps {
  userProfile: UserProfile | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  notifications: NotificationItem[];
  onOpenNotifications: () => void;
  onOpenQRScanner: () => void;
  onToggleSidebar?: () => void;
  isOnline: boolean;
  onPromptInstall?: () => void;
  isInstalled?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  userProfile,
  activeTab,
  setActiveTab,
  notifications,
  onOpenNotifications,
  onOpenQRScanner,
  onToggleSidebar,
  isOnline,
  onPromptInstall,
  isInstalled = false
}) => {
  const [timeString, setTimeString] = useState<string>('');
  const unreadCount = notifications.filter(n => !n.isRead).length;

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Course Badge */}
          <div className="flex items-center gap-3">
            {/* Mobile Menu trigger icon */}
            {userProfile && onToggleSidebar && (
              <button
                id="mobile-header-menu-btn"
                onClick={onToggleSidebar}
                className="md:hidden p-2 rounded-xl bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer border border-slate-700/50"
                aria-label="Open navigation sidebar"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}

            <div 
              onClick={() => setActiveTab('dashboard')} 
              className="flex items-center gap-2.5 cursor-pointer select-none"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800/90 flex items-center justify-center shadow-sm overflow-hidden p-1">
                <img 
                  src="/logo-1.png" 
                  alt="Attend My Class" 
                  className="w-full h-full object-contain" 
                  onError={(e) => {
                    // Fallback to Compass icon if image fails to render
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold tracking-tight text-white text-lg">Attend My Class</span>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full hidden lg:inline-block">
                    Student Portal
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          {userProfile && (
            <nav className="hidden lg:flex items-center gap-2 text-sm font-medium">
              <button
                id="nav-tab-dashboard"
                onClick={() => setActiveTab('dashboard')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === 'dashboard'
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                Dashboard
              </button>
              <button
                id="nav-tab-attendance"
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === 'history'
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                History
              </button>
              <button
                id="nav-tab-requests"
                onClick={() => setActiveTab('requests')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === 'requests'
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                Corrections
              </button>
              <button
                id="nav-tab-profile"
                onClick={() => setActiveTab('profile')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  activeTab === 'profile'
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                Profile
              </button>
            </nav>
          )}

          {/* Actions & Status */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Live Clock & Network (Desktop) */}
            <div className="hidden xl:flex items-center gap-2 text-xs text-slate-400">
              <span className="font-mono">{timeString}</span>
              <span className="w-1 h-1 bg-slate-700 rounded-full" />
              {isOnline ? (
                <span className="flex items-center gap-1 text-emerald-500">
                  <Wifi className="w-3 h-3" /> Online
                </span>
              ) : (
                <span className="flex items-center gap-1 text-amber-500">
                  <WifiOff className="w-3 h-3" /> Offline
                </span>
              )}
            </div>

            {/* PWA Install Button (Desktop & Tablet) */}
            {!isInstalled && onPromptInstall && (
              <button
                id="header-install-pwa-btn"
                onClick={onPromptInstall}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 text-xs font-semibold rounded-xl border border-slate-700 transition-colors cursor-pointer"
                title="Install App as PWA"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install App</span>
              </button>
            )}

            {/* Desktop Scan QR Button */}
            {userProfile && (
              <button
                id="header-scan-qr-btn"
                onClick={onOpenQRScanner}
                className="hidden md:flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-xl shadow-md hover:shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>Scan QR</span>
              </button>
            )}

            {/* Notification Bell */}
            {userProfile && (
              <button
                id="notifications-bell-btn"
                onClick={onOpenNotifications}
                className="relative p-2 text-slate-400 hover:text-emerald-400 hover:bg-slate-800/50 rounded-full transition-colors cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-rose-500 border-2 border-slate-900 text-transparent rounded-full flex items-center justify-center animate-pulse">
                  </span>
                )}
              </button>
            )}

            {/* Student Profile Chip */}
            {userProfile && (
              <div 
                onClick={() => setActiveTab('profile')}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 hover:bg-slate-800/80 rounded-xl cursor-pointer transition-all"
                title="View Profile"
              >
                <div className="w-8 h-8 rounded-full bg-emerald-700 overflow-hidden flex items-center justify-center font-bold text-xs text-emerald-100 shadow-sm border border-slate-700">
                  {userProfile.photoUrl ? (
                    <img src={userProfile.photoUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    userProfile.avatarUrl || userProfile.fullName.charAt(0)
                  )}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-sm font-medium text-slate-200 leading-none">{userProfile.fullName}</p>
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </header>
  );
};
