import React from 'react';
import { 
  LayoutDashboard, CalendarCheck, QrCode, FileEdit, Menu, 
  Sparkles, Bell
} from 'lucide-react';
import { NotificationItem } from '../types';

interface MobileBottomNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenQRScanner: () => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
  notifications: NotificationItem[];
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenQRScanner,
  onToggleSidebar,
  isSidebarOpen,
  notifications
}) => {
  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <nav 
      id="iphone-bottom-nav"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-slate-900/90 backdrop-blur-2xl border-t border-slate-800/80 shadow-[0_-10px_35px_rgba(0,0,0,0.6)] px-2 pt-2 pb-5 transition-all"
    >
      {/* iOS Tab Items Grid */}
      <div className="grid grid-cols-5 items-center justify-items-center max-w-md mx-auto">
        
        {/* 1. Dashboard Tab */}
        <button
          id="mobile-bottom-nav-dashboard"
          onClick={() => setActiveTab('dashboard')}
          className={`flex flex-col items-center justify-center gap-1 w-full py-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'dashboard'
              ? 'text-emerald-400 font-bold scale-105'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className={`p-1 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-emerald-500/15 ring-1 ring-emerald-500/30' : ''}`}>
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <span className="text-[10px] tracking-tight leading-none">Home</span>
        </button>

        {/* 2. Attendance History Tab */}
        <button
          id="mobile-bottom-nav-history"
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center justify-center gap-1 w-full py-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'history'
              ? 'text-emerald-400 font-bold scale-105'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className={`p-1 rounded-xl transition-all ${activeTab === 'history' ? 'bg-emerald-500/15 ring-1 ring-emerald-500/30' : ''}`}>
            <CalendarCheck className="w-5 h-5" />
          </div>
          <span className="text-[10px] tracking-tight leading-none">History</span>
        </button>

        {/* 3. Center Elevated iPhone Scan QR Button */}
        <div className="flex flex-col items-center justify-center -mt-6">
          <button
            id="mobile-bottom-nav-scan-qr"
            onClick={onOpenQRScanner}
            className="w-13 h-13 rounded-full bg-gradient-to-tr from-emerald-600 via-emerald-500 to-teal-400 text-white shadow-lg shadow-emerald-600/40 border-3 border-slate-900 flex items-center justify-center transition-all transform active:scale-95 hover:scale-105 cursor-pointer ring-2 ring-emerald-400/40"
            aria-label="Scan Daily QR Attendance"
          >
            <QrCode className="w-6 h-6" />
          </button>
          <span className="text-[10px] font-bold text-emerald-400 tracking-tight leading-none mt-1">Scan</span>
        </div>

        {/* 4. Correction Requests Tab */}
        <button
          id="mobile-bottom-nav-requests"
          onClick={() => setActiveTab('requests')}
          className={`flex flex-col items-center justify-center gap-1 w-full py-1 rounded-xl transition-all cursor-pointer ${
            activeTab === 'requests'
              ? 'text-emerald-400 font-bold scale-105'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className={`p-1 rounded-xl transition-all ${activeTab === 'requests' ? 'bg-emerald-500/15 ring-1 ring-emerald-500/30' : ''}`}>
            <FileEdit className="w-5 h-5" />
          </div>
          <span className="text-[10px] tracking-tight leading-none">Requests</span>
        </button>

        {/* 5. Togglable Sidebar Menu Button */}
        <button
          id="mobile-bottom-nav-sidebar-toggle"
          onClick={onToggleSidebar}
          className={`relative flex flex-col items-center justify-center gap-1 w-full py-1 rounded-xl transition-all cursor-pointer ${
            isSidebarOpen || activeTab === 'profile'
              ? 'text-emerald-400 font-bold scale-105'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <div className={`p-1 rounded-xl transition-all ${isSidebarOpen || activeTab === 'profile' ? 'bg-emerald-500/15 ring-1 ring-emerald-500/30' : ''}`}>
            <Menu className="w-5 h-5" />
          </div>
          <span className="text-[10px] tracking-tight leading-none">Menu</span>

          {unreadCount > 0 && (
            <span className="absolute top-0 right-3 w-3.5 h-3.5 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </button>

      </div>
    </nav>
  );
};
