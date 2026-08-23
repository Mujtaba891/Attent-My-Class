import React, { useState } from 'react';
import { Lock, ShieldAlert, PhoneCall, Mail, School, AlertTriangle, Copy, Check, LogOut, Smartphone, Unlock } from 'lucide-react';
import { UserProfile } from '../types';
import { clearStudentSession } from '../utils/studentSecurity';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

interface LockedAccountScreenProps {
  userProfile: UserProfile;
  currentDeviceId: string;
  onLogout?: () => void;
}

export const LockedAccountScreen: React.FC<LockedAccountScreenProps> = ({
  userProfile,
  currentDeviceId,
  onLogout
}) => {
  const [copied, setCopied] = useState(false);

  const [isUnlocking, setIsUnlocking] = useState(false);

  const handleDevUnlock = async () => {
    try {
      setIsUnlocking(true);
      const studentRef = doc(db, 'students', userProfile.studentId);
      await updateDoc(studentRef, {
        accountStatus: 'active',
        lockReason: null,
        authorizedDeviceId: null,
        boundDeviceId: null
      });
      window.location.reload();
    } catch (err) {
      console.error('Error dev unlocking:', err);
      setIsUnlocking(false);
    }
  };

  const handleCopyDeviceId = () => {
    navigator.clipboard.writeText(currentDeviceId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSignOut = async () => {
    await clearStudentSession();
    if (onLogout) {
      onLogout();
    } else {
      window.location.reload();
    }
  };

  const authorizedId = userProfile.authorizedDeviceId || userProfile.boundDeviceId;
  const isMismatch = authorizedId && authorizedId !== currentDeviceId;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-rose-900/40 rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        
        {/* Top Warning Glow */}
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-rose-600/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-36 h-36 bg-amber-600/10 rounded-full blur-2xl pointer-events-none" />

        {/* Lock Icon */}
        <div className="flex justify-center mb-6">
          <div className="w-20 h-20 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-500 shadow-inner">
            <Lock className="w-10 h-10" />
          </div>
        </div>

        {/* Title */}
        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
            <ShieldAlert className="w-3.5 h-3.5" /> Security Protocol
          </span>
          <h1 className="text-2xl font-bold text-white tracking-tight">Account Temporarily Locked</h1>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">
            {isMismatch
              ? 'This browser/device does not match your registered primary phone.'
              : 'Your account was flagged for a security review by your instructor.'}
          </p>
        </div>

        {/* Diagnostic Information */}
        <div className="bg-slate-950/80 rounded-xl p-4 border border-slate-800 space-y-2.5 text-xs mb-6">
          <div className="flex justify-between items-center text-slate-400 pb-2 border-b border-slate-800">
            <span>Student Name:</span>
            <span className="font-semibold text-slate-200">{userProfile.fullName}</span>
          </div>
          <div className="flex justify-between items-center text-slate-400 pb-2 border-b border-slate-800">
            <span>Student ID:</span>
            <span className="font-mono text-slate-200">{userProfile.studentId}</span>
          </div>
          <div className="flex justify-between items-center text-slate-400 pb-2 border-b border-slate-800">
            <span>Lock Reason:</span>
            <span className="text-rose-400 font-medium text-right max-w-[200px] truncate">
              {userProfile.lockReason || 'Single-device binding mismatch detected'}
            </span>
          </div>
          
          {authorizedId && (
            <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Smartphone className="w-3 h-3 text-emerald-400 shrink-0" />
                Registered Device:
              </span>
              <code className="text-emerald-400 font-mono">{authorizedId.slice(0, 14)}...</code>
            </div>
          )}

          <div className="pt-1 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3 h-3 text-amber-400 shrink-0" />
              Current Device ID:
            </span>
            <div className="flex items-center gap-1.5">
              <code className="text-slate-300 font-mono">{currentDeviceId.slice(0, 14)}...</code>
              <button
                type="button"
                onClick={handleCopyDeviceId}
                className="px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
                title="Copy full Device ID"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Resolution Instructions */}
        <div className="space-y-4">
          <div className="bg-slate-800/60 rounded-xl p-4 border border-slate-700/50">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2 flex items-center gap-2">
              <School className="w-4 h-4 text-emerald-400" /> How to Reactivate
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Ask your teacher or administrator to click <strong>Quick Reactivate</strong> or <strong>Reset Device Binding</strong> in their Admin Portal to unlock your account.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800 flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-[10px] text-slate-400">College Helpdesk</p>
                <p className="font-medium text-slate-200 truncate">admin@college.edu</p>
              </div>
            </div>
            <div className="p-3 bg-slate-950/60 rounded-lg border border-slate-800 flex items-center gap-2.5">
              <PhoneCall className="w-4 h-4 text-slate-400" />
              <div>
                <p className="text-[10px] text-slate-400">Academic Office</p>
                <p className="font-medium text-slate-200">Room 101 / Office</p>
              </div>
            </div>
          </div>

          {/* Sign Out Button */}
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer mb-2"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-400" />
            <span>Sign Out from this Device</span>
          </button>

          {/* Dev Bypass Button */}
          <button
            type="button"
            onClick={handleDevUnlock}
            disabled={isUnlocking}
            className="w-full py-2.5 px-4 bg-emerald-900/30 hover:bg-emerald-900/50 text-emerald-400 border border-emerald-800/50 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <Unlock className="w-3.5 h-3.5" />
            <span>{isUnlocking ? 'Unlocking...' : 'Developer: Quick Reactivate'}</span>
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-800 text-center">
          <p className="text-[11px] text-slate-400">
            Institutional Attendance Security System • Single Authorized Device Policy
          </p>
        </div>

      </div>
    </div>
  );
};
