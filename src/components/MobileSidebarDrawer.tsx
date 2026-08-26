import React from 'react';
import { 
  X, LayoutDashboard, CalendarCheck, FileEdit, User, 
  Bell, ShieldCheck, Clock, Wifi, WifiOff, ChevronRight, School,
  QrCode, BookOpen, MapPin, Sparkles, Smartphone, Calendar, Building2
} from 'lucide-react';
import { UserProfile, NotificationItem, AttendanceSession, CollegeHoliday } from '../types';
import { getDeviceDescription } from '../utils/device';

interface MobileSidebarDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile | null;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  notifications: NotificationItem[];
  onOpenNotifications: () => void;
  onOpenQRScanner: () => void;
  onOpenHolidaysModal?: () => void;
  todayHoliday?: CollegeHoliday | null;
  holidaysCount?: number;
  isOnline: boolean;
  todaySessions?: AttendanceSession[];
}

export const MobileSidebarDrawer: React.FC<MobileSidebarDrawerProps> = ({
  isOpen,
  onClose,
  userProfile,
  activeTab,
  setActiveTab,
  notifications,
  onOpenNotifications,
  onOpenQRScanner,
  onOpenHolidaysModal,
  todayHoliday,
  holidaysCount = 28,
  isOnline,
  todaySessions = []
}) => {
  if (!isOpen) return null;

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleNavClick = (tab: string) => {
    setActiveTab(tab);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 md:hidden flex">
      {/* iOS Frosted Dimmed Backdrop */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
      />

      {/* iOS Slide-over Sidebar Panel */}
      <div 
        id="mobile-sidebar-drawer"
        className="relative w-[85%] max-w-sm bg-slate-900/95 backdrop-blur-2xl border-r border-slate-800/80 text-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-left duration-300 rounded-r-3xl z-10"
      >
        
        <div className="p-5 space-y-5">
          
          {/* iOS Top Bar with Grabber & Brand */}
          <div className="space-y-3">
            {/* Centered iOS Grabber pill */}
            <div className="w-10 h-1.5 bg-slate-700/80 rounded-full mx-auto" />

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800/90 flex items-center justify-center shadow-sm overflow-hidden p-1">
                  <img 
                    src="/logo-1.png" 
                    alt="Attend My Class" 
                    className="w-full h-full object-contain" 
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
                <div>
                  <h2 className="text-base font-bold tracking-tight text-white leading-tight">Attend My Class</h2>
                  <p className="text-[11px] font-medium text-emerald-400">
                    {userProfile?.mdc ? `MDC: ${userProfile.mdc}` : 'College Student Portal'}
                  </p>
                </div>
              </div>

              <button
                id="close-mobile-sidebar-btn"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer border border-slate-700/50 shadow-sm"
                aria-label="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Student Profile Card (iOS Styled Island) */}
          {userProfile && (
            <div className="bg-slate-950/70 border border-slate-800/90 rounded-2xl p-4 shadow-inner space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-950/80 border border-emerald-500/40 overflow-hidden flex items-center justify-center text-2xl shadow-sm">
                  {userProfile.photoUrl ? (
                    <img src={userProfile.photoUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    userProfile.avatarUrl || '🎓'
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">{userProfile.fullName}</h3>
                  <p className="text-xs font-mono text-emerald-400 truncate">@{userProfile.username}</p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {userProfile.semester || 'Semester 1'}{userProfile.rollNumber ? ` • ${userProfile.rollNumber}` : ''}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Device Status:</span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-full font-medium">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  <span>Bound Hardware</span>
                </span>
              </div>
            </div>
          )}

          {/* Quick Action: Prominent Scan QR Button */}
          {userProfile && (
            <button
              id="sidebar-scan-qr-btn"
              onClick={() => {
                onClose();
                onOpenQRScanner();
              }}
              className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-sm font-semibold rounded-2xl shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all cursor-pointer border border-emerald-400/30"
            >
              <QrCode className="w-4 h-4" />
              <span>Scan Classroom QR</span>
            </button>
          )}

          {/* Navigation Items (iOS List Group Style) */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2">
              Menu Navigation
            </span>

            <div className="bg-slate-950/50 border border-slate-800/80 rounded-2xl overflow-hidden divide-y divide-slate-800/60 shadow-sm">
              <button
                id="sidebar-link-dashboard"
                onClick={() => handleNavClick('dashboard')}
                className={`w-full px-4 py-3 flex items-center justify-between transition-colors text-left ${
                  activeTab === 'dashboard'
                    ? 'bg-emerald-500/15 text-emerald-300 font-semibold'
                    : 'text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <LayoutDashboard className={`w-4 h-4 ${activeTab === 'dashboard' ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span className="text-sm">Dashboard</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              <button
                id="sidebar-link-history"
                onClick={() => handleNavClick('history')}
                className={`w-full px-4 py-3 flex items-center justify-between transition-colors text-left ${
                  activeTab === 'history'
                    ? 'bg-emerald-500/15 text-emerald-300 font-semibold'
                    : 'text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <CalendarCheck className={`w-4 h-4 ${activeTab === 'history' ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span className="text-sm">Attendance History</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              <button
                id="sidebar-link-requests"
                onClick={() => handleNavClick('requests')}
                className={`w-full px-4 py-3 flex items-center justify-between transition-colors text-left ${
                  activeTab === 'requests'
                    ? 'bg-emerald-500/15 text-emerald-300 font-semibold'
                    : 'text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <FileEdit className={`w-4 h-4 ${activeTab === 'requests' ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span className="text-sm">Correction Requests</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    Max 2/mo
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </div>
              </button>

              <button
                id="sidebar-link-profile"
                onClick={() => handleNavClick('profile')}
                className={`w-full px-4 py-3 flex items-center justify-between transition-colors text-left ${
                  activeTab === 'profile'
                    ? 'bg-emerald-500/15 text-emerald-300 font-semibold'
                    : 'text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <User className={`w-4 h-4 ${activeTab === 'profile' ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span className="text-sm">Student Profile</span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-500" />
              </button>

              {onOpenHolidaysModal && (
                <button
                  id="sidebar-link-holidays"
                  onClick={() => {
                    onClose();
                    onOpenHolidaysModal();
                  }}
                  className="w-full px-4 py-3 flex items-center justify-between transition-colors text-left text-slate-200 hover:bg-slate-800/60 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    <div>
                      <span className="text-sm">Academic Holidays</span>
                      {todayHoliday && (
                        <span className="block text-[10px] text-amber-400 font-semibold">
                          Off today: {todayHoliday.name}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {holidaysCount} Days
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-500" />
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* Notifications Trigger in Sidebar */}
          {userProfile && (
            <button
              id="sidebar-notifications-btn"
              onClick={() => {
                onClose();
                onOpenNotifications();
              }}
              className="w-full p-3.5 bg-slate-950/60 hover:bg-slate-800/60 border border-slate-800/80 rounded-2xl flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">Class Notifications</h4>
                  <p className="text-[11px] text-slate-400">Lectures & department alerts</p>
                </div>
              </div>
              {unreadCount > 0 ? (
                <span className="px-2 py-0.5 bg-rose-500 text-white text-[11px] font-extrabold rounded-full animate-bounce">
                  {unreadCount} new
                </span>
              ) : (
                <ChevronRight className="w-4 h-4 text-slate-500" />
              )}
            </button>
          )}

          {/* Dynamic Academic & Current Session Info Card */}
          {(() => {
            const activeSession = todaySessions.find(s => s.isActive) || todaySessions[0];
            if (activeSession) {
              return (
                <div className="bg-slate-950/40 border border-emerald-500/30 rounded-2xl p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-400 font-semibold text-[11px]">
                      <School className="w-3.5 h-3.5" />
                      <span>Live Session Info (Firestore)</span>
                    </div>
                    {activeSession.isActive && (
                      <span className="flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 animate-pulse">
                        LIVE
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-300 space-y-1">
                    <p><strong className="text-slate-400">Subject:</strong> {activeSession.subject}</p>
                    <p><strong className="text-slate-400">Topic:</strong> {activeSession.topic}</p>
                    <p><strong className="text-slate-400">Classroom:</strong> {activeSession.classroom}</p>
                    <p><strong className="text-slate-400">Instructor:</strong> {activeSession.instructor}</p>
                    <p><strong className="text-slate-400">Time Window:</strong> {activeSession.startTime} – {activeSession.endTime}</p>
                  </div>
                </div>
              );
            }

            return (
              <div className="bg-slate-950/40 border border-slate-800/60 rounded-2xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold text-[11px]">
                  <School className="w-3.5 h-3.5" />
                  <span>Student Academic Info</span>
                </div>
                <div className="text-[11px] text-slate-300 space-y-1">
                  <p><strong className="text-slate-400">Course:</strong> {userProfile?.course || 'Undergraduate Programme'}</p>
                  <p><strong className="text-slate-400">Department:</strong> {userProfile?.department || userProfile?.major || 'Academic Department'}</p>
                  <p><strong className="text-slate-400">Semester:</strong> {userProfile?.semester || 'Semester 1'} ({userProfile?.section || 'Section A'})</p>
                  {userProfile?.mdc && <p><strong className="text-slate-400">MDC:</strong> {userProfile.mdc}</p>}
                </div>
              </div>
            );
          })()}

        </div>

        {/* Footer info: Connectivity & Device */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/80 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <Smartphone className="w-3 h-3 text-slate-500" />
              <span className="truncate max-w-[150px]">{getDeviceDescription()}</span>
            </span>
            {isOnline ? (
              <span className="flex items-center gap-1 text-emerald-400 font-medium">
                <Wifi className="w-3 h-3" /> Online
              </span>
            ) : (
              <span className="flex items-center gap-1 text-amber-400 font-medium">
                <WifiOff className="w-3 h-3" /> Offline
              </span>
            )}
          </div>
          <p className="text-[10px] text-center text-slate-500">
            Attend My Class • Geology Class Portal
          </p>
        </div>

      </div>
    </div>
  );
};
