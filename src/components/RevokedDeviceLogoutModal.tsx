import React from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase/config';

interface Props {
  isOpen: boolean;
  message?: string;
  onLoggedOut?: () => void;
}

export const RevokedDeviceLogoutModal: React.FC<Props> = ({ isOpen, message, onLoggedOut }) => {
  if (!isOpen) return null;

  const handleManualLogout = async () => {
    try {
      // 1. Wipe local stored credentials
      localStorage.clear();
      sessionStorage.clear();

      // 2. Sign out from Firebase Auth
      await signOut(auth);

      if (onLoggedOut) {
        onLoggedOut();
      } else {
        window.location.href = '/';
      }
    } catch (err) {
      console.error('Error during manual logout:', err);
      if (onLoggedOut) {
        onLoggedOut();
      } else {
        window.location.href = '/';
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md p-6 bg-slate-900 border border-rose-500/40 rounded-2xl shadow-2xl text-center">
        {/* Warning Icon */}
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>

        <h3 className="text-lg font-bold text-white mb-2">
          Session Terminated by Administrator
        </h3>
        
        <p className="text-sm text-slate-300 mb-6 leading-relaxed">
          {message || 'Your access on this secondary/unauthorized device has been revoked by your instructor. Please log out and use your primary registered device.'}
        </p>

        {/* Manual Logout Button */}
        <button
          type="button"
          onClick={handleManualLogout}
          className="w-full py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-bold text-sm shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span>Log Out of This Device</span>
        </button>
      </div>
    </div>
  );
};
