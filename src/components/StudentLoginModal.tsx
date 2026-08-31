import React, { useState } from 'react';
import { 
  KeyRound, User, Lock, AlertCircle, ArrowRight, RefreshCw, X, ShieldAlert, School
} from 'lucide-react';
import { signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { UserProfile } from '../types';
import { getOrCreateDeviceId, getDeviceDescription } from '../utils/device';
import { verifyStudentDeviceBeforeScan } from '../utils/studentSecurity';

interface StudentLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (userProfile: UserProfile) => void;
  onAccountLocked: (userProfile: UserProfile) => void;
}

export const StudentLoginModal: React.FC<StudentLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  onAccountLocked
}) => {
  const [identifier, setIdentifier] = useState<string>(''); // username or email
  const [password, setPassword] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const uid = result.user.uid;
      const email = result.user.email || '';

      // Fetch profile from Firestore
      let studentDocSnap = await getDoc(doc(db, 'students', uid)).catch(() => null);
      if (!studentDocSnap || !studentDocSnap.exists()) {
        studentDocSnap = await getDoc(doc(db, 'users', uid)).catch(() => null);
      }

      // Check by email if not found by UID
      let profile: UserProfile | null = null;
      if (studentDocSnap && studentDocSnap.exists()) {
        profile = studentDocSnap.data() as UserProfile;
      } else if (email) {
        const studentsRef = collection(db, 'students');
        const q = query(studentsRef, where('email', '==', email.toLowerCase()));
        const snap = await getDocs(q).catch(() => null);
        if (snap && !snap.empty) {
          profile = snap.docs[0].data() as UserProfile;
        }
      }

      if (!profile) {
        setErrorMsg('No registered student profile found for this Google account. Please complete Step 1 & 2 Registration first.');
        setIsSubmitting(false);
        return;
      }

      const currentDeviceId = getOrCreateDeviceId();
      const currentDeviceModel = getDeviceDescription();

      // Verify device with remote hardware check guard
      const verification = await verifyStudentDeviceBeforeScan(profile.id, currentDeviceId, currentDeviceModel);

      onLoginSuccess(verification.profile || profile);
      onClose();
    } catch (err: any) {
      if (err?.message?.includes('unlinked')) {
        console.warn('Login warning:', err.message);
        setErrorMsg(err.message);
        setIsSubmitting(false);
        return;
      }
      if (err?.message?.includes('Hardware mismatch') || err?.message?.includes('Account locked')) {
        const lockedProfile: UserProfile = {
          id: auth.currentUser?.uid || 'student',
          studentId: 'STUDENT',
          fullName: 'Student Account',
          username: 'student',
          email: auth.currentUser?.email || '',
          semester: 'Semester 1',
          accountStatus: 'locked',
          lockReason: err.message,
          registeredAt: new Date().toISOString()
        };
        onAccountLocked(lockedProfile);
        onClose();
        return;
      }
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        console.info('Google sign-in popup closed by student.');
      } else if (err?.code === 'auth/popup-blocked') {
        setErrorMsg('Sign-in popup was blocked by your browser. Please allow popups or use Username & Password.');
      } else {
        console.error('Google login error:', err);
        setErrorMsg(err?.message || 'Google sign-in failed. Please try with username/password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setErrorMsg('Please enter your student username/email and password.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    // Determine email format: if username entered without @, format as @student.college.edu
    const emailToUse = identifier.includes('@') 
      ? identifier.trim().toLowerCase() 
      : `${identifier.trim().toLowerCase()}@student.college.edu`;

    let uid = '';
    let profile: UserProfile | null = null;

    try {
      try {
        // 1. Firebase Auth SignIn
        const userCred = await signInWithEmailAndPassword(auth, emailToUse, password);
        uid = userCred.user.uid;
      } catch (authErr: any) {
        if (authErr?.code === 'auth/operation-not-allowed' || authErr?.code === 'auth/configuration-not-found') {
          // Direct student query fallback from Firestore
          const studentsRef = collection(db, 'students');
          let q = query(studentsRef, where('email', '==', emailToUse));
          let snap = await getDocs(q).catch(() => null);
          if (!snap || snap.empty) {
            q = query(studentsRef, where('username', '==', identifier.trim().toLowerCase()));
            snap = await getDocs(q).catch(() => null);
          }

          if (snap && !snap.empty) {
            profile = snap.docs[0].data() as UserProfile;
          } else {
            throw new Error('Student account not found. Please register first.');
          }
        } else {
          throw authErr;
        }
      }

      // 2. Fetch Student Profile if not already fetched in fallback
      if (!profile && uid) {
        let studentDocSnap = await getDoc(doc(db, 'students', uid)).catch(() => null);
        if (!studentDocSnap || !studentDocSnap.exists()) {
          studentDocSnap = await getDoc(doc(db, 'users', uid)).catch(() => null);
        }

        if (studentDocSnap && studentDocSnap.exists()) {
          profile = studentDocSnap.data() as UserProfile;
        }
      }

      if (!profile) {
        setErrorMsg('Student record not found in college database.');
        setIsSubmitting(false);
        return;
      }

      const currentDeviceId = getOrCreateDeviceId();
      const currentDeviceModel = getDeviceDescription();

      // 3. Verify Hardware Device via security guard
      const verification = await verifyStudentDeviceBeforeScan(profile.id, currentDeviceId, currentDeviceModel);

      // 4. Success
      onLoginSuccess(verification.profile || profile);
      onClose();
    } catch (err: any) {
      if (err?.message?.includes('unlinked')) {
        console.warn('Login warning:', err.message);
        setErrorMsg(err.message);
        setIsSubmitting(false);
        return;
      }
      console.error('Login error:', err);
      if (err?.message?.includes('Hardware mismatch') || err?.message?.includes('Account locked')) {
        const lockedProfile: UserProfile = {
          id: uid || profile?.id || 'student',
          studentId: profile?.studentId || 'STUDENT',
          fullName: profile?.fullName || 'Student Account',
          username: profile?.username || identifier,
          email: profile?.email || emailToUse,
          semester: profile?.semester || 'Semester 1',
          accountStatus: 'locked',
          lockReason: err.message,
          registeredAt: new Date().toISOString()
        };
        onAccountLocked(lockedProfile);
        onClose();
        return;
      }
      if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password' || err?.code === 'auth/user-not-found') {
        setErrorMsg('Invalid username or password. Please verify your credentials.');
      } else {
        setErrorMsg(err?.message || 'Login failed. Please check connection and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-4 sm:p-7 shadow-2xl space-y-3 sm:space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-2 sm:pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <KeyRound className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">Student Account Sign In</h2>
              <p className="text-[10px] sm:text-xs text-slate-400">Sign in to your bound device</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 sm:p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Quick Google Sign In */}
        <div>
          <button
            type="button"
            id="google-login-btn"
            onClick={handleGoogleLogin}
            disabled={isSubmitting}
            className="w-full py-2 sm:py-2.5 px-4 bg-slate-950 hover:bg-slate-800/80 border border-slate-700 hover:border-slate-600 rounded-xl text-white text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-2 sm:gap-3 transition-colors cursor-pointer disabled:opacity-50"
          >
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span>Sign in with Google</span>
          </button>

          <div className="flex items-center gap-2 sm:gap-3 my-2.5 sm:my-3">
            <div className="flex-1 h-px bg-slate-800" />
            <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Or with Username / Email</span>
            <div className="flex-1 h-px bg-slate-800" />
          </div>
        </div>

        <form onSubmit={handleLogin} className="space-y-3 sm:space-y-4">
          <div>
            <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Geology Username or Email
            </label>
            <div className="relative">
              <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 sm:left-3.5 top-2.5 sm:top-3" />
              <input
                id="login-username-input"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. mujtabaalam010"
                className="w-full pl-8 sm:pl-10 pr-3 sm:pr-3.5 py-2 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-[11px] sm:text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 sm:left-3.5 top-2.5 sm:top-3" />
              <input
                id="login-password-input"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-8 sm:pl-10 pr-3 sm:pr-3.5 py-2 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-[11px] sm:text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-950/60 border border-rose-800 text-rose-300 text-[11px] sm:text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-1 sm:pt-2">
            <button
              id="submit-student-login-btn"
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] sm:text-sm font-semibold rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-colors disabled:opacity-50 cursor-pointer shadow-lg"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin" />
                  <span>Verifying Device & Credentials...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="pt-2 border-t border-slate-800/80 text-center">
          <p className="text-[10px] sm:text-[11px] text-slate-400 flex items-center justify-center gap-1">
            <ShieldAlert className="w-3 h-3 text-emerald-400" /> Single Device Security Policy Enforced
          </p>
        </div>

      </div>
    </div>
  );
};
