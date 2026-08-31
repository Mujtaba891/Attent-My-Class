import React, { useState } from 'react';
import { 
  User, Mail, Lock, ShieldCheck, 
  CheckCircle2, AlertCircle, School, RefreshCw,
  Hash, UserPlus, ArrowRight, BookOpen
} from 'lucide-react';
import { 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInAnonymously 
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { auth, db } from '../firebase/config';
import { UserProfile } from '../types';
import { getOrCreateDeviceId, getDeviceDescription } from '../utils/device';

interface RegistrationFlowProps {
  onRegistrationComplete: (userProfile: UserProfile) => void;
  onOpenLogin: () => void;
  isOnline: boolean;
}

export const RegistrationFlow: React.FC<RegistrationFlowProps> = ({
  onRegistrationComplete,
  onOpenLogin,
  isOnline
}) => {
  // Account Creation Inputs
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [rollNumber, setRollNumber] = useState<string>('');
  const [semester, setSemester] = useState<string>('Semester 1');
  const [section, setSection] = useState<string>('Section A');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Final Registration Submission
  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setFormError('Please enter your full name.');
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (!password || password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    const deviceId = getOrCreateDeviceId();
    const deviceInfo = getDeviceDescription();

    // Derive username from email or name
    const rawUsername = trimmedEmail.split('@')[0].replace(/[^a-z0-9]/g, '');
    const username = rawUsername || trimmedName.toLowerCase().replace(/[^a-z0-9]/g, '');

    setIsSubmitting(true);
    setFormError(null);

    try {
      // 1. Create Firebase Auth user
      let uid = '';
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        uid = userCredential.user.uid;
      } catch (authErr: any) {
        if (authErr?.code === 'auth/email-already-in-use') {
          setFormError('This email is already registered. Please sign in or use a different email.');
          setIsSubmitting(false);
          return;
        } else if (authErr?.code === 'auth/weak-password') {
          setFormError('The password is too weak. Please use at least 6 characters.');
          setIsSubmitting(false);
          return;
        } else if (authErr?.code === 'auth/invalid-email') {
          setFormError('Invalid email format. Please check your email.');
          setIsSubmitting(false);
          return;
        } else if (authErr?.code === 'auth/operation-not-allowed' || authErr?.code === 'auth/configuration-not-found') {
          // Fallback to anonymous auth or generated UID
          try {
            const anonCred = await signInAnonymously(auth);
            uid = anonCred.user.uid;
          } catch {
            uid = `student_${Math.random().toString(36).substring(2, 10)}_${Date.now().toString(36)}`;
          }
        } else {
          throw authErr;
        }
      }

      // 2. Build student User Profile with Single-Device Binding
      const nowIso = new Date().toISOString();
      const studentRoll = rollNumber.trim() || `ROLL-${Math.floor(100 + Math.random() * 900)}`;

      const newProfile: UserProfile = {
        id: uid,
        studentId: uid,
        institutionalId: studentRoll,
        fullName: trimmedName,
        username: username,
        email: trimmedEmail,
        rollNumber: studentRoll,
        course: 'Undergraduate Programme (FYUP)',
        department: 'Academic Department',
        semester: semester,
        section: section,
        major: 'Information Technology',
        minor: 'Applied IT',
        mdc: 'Geology',
        skills: 'HTML & Web Design',
        vac1: 'Environmental Studies',
        vac2: 'Ethics & Values',
        aec: 'Communicative English',
        photoUrl: '',
        avatarUrl: '🎓',
        boundDeviceId: deviceId,
        authorizedDeviceId: deviceId,
        authorizedDeviceModel: deviceInfo,
        deviceInfo: deviceInfo,
        accountStatus: 'active',
        registeredAt: nowIso,
        updatedAt: nowIso
      };

      // 3. Save User Profile in Firestore
      await setDoc(doc(db, 'students', uid), newProfile).catch((err) => console.warn('students doc write note:', err));
      await setDoc(doc(db, 'users', uid), newProfile).catch((err) => console.warn('users doc write note:', err));

      // 4. Claim username
      await setDoc(doc(db, 'usernames', username), {
        username: username,
        uid: uid,
        claimedAt: nowIso
      }).catch(() => {});

      // 5. Trigger celebratory confetti
      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.6 }
      });

      onRegistrationComplete(newProfile);
    } catch (err: any) {
      console.error('Registration failed:', err);
      if (err?.code === 'auth/email-already-in-use') {
        setFormError('This email is already registered. Please sign in or use a different email.');
      } else if (err?.code === 'auth/weak-password') {
        setFormError('The password is too weak. Please use at least 6 characters.');
      } else if (err?.code === 'auth/invalid-email') {
        setFormError('Invalid email format. Please check your email.');
      } else {
        setFormError(err?.message || 'Failed to complete registration. Please check your details and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleRegistration = async () => {
    setIsSubmitting(true);
    setFormError(null);

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const uid = user.uid;
      const deviceId = getOrCreateDeviceId();
      const deviceInfo = getDeviceDescription();
      const nowIso = new Date().toISOString();
      const studentRoll = rollNumber.trim() || `ROLL-${Math.floor(100 + Math.random() * 900)}`;
      const studentName = user.displayName || fullName.trim() || 'College Student';
      const studentEmail = user.email || email.trim() || `${uid}@student.college.edu`;
      const rawUsername = (user.email ? user.email.split('@')[0] : studentName).toLowerCase().replace(/[^a-z0-9]/g, '');

      const newProfile: UserProfile = {
        id: uid,
        studentId: uid,
        institutionalId: studentRoll,
        fullName: studentName,
        username: rawUsername || `student_${uid.slice(0, 5)}`,
        email: studentEmail,
        rollNumber: studentRoll,
        course: 'Undergraduate Programme (FYUP)',
        department: 'Academic Department',
        semester: semester,
        section: section,
        major: 'Information Technology',
        minor: 'Applied IT',
        mdc: 'Geology',
        skills: 'HTML & Web Design',
        vac1: 'Environmental Studies',
        vac2: 'Ethics & Values',
        aec: 'Communicative English',
        photoUrl: user.photoURL || '',
        avatarUrl: '🎓',
        boundDeviceId: deviceId,
        authorizedDeviceId: deviceId,
        authorizedDeviceModel: deviceInfo,
        deviceInfo: deviceInfo,
        accountStatus: 'active',
        registeredAt: nowIso,
        updatedAt: nowIso
      };

      await setDoc(doc(db, 'students', uid), newProfile).catch((err) => console.warn('students write note:', err));
      await setDoc(doc(db, 'users', uid), newProfile).catch((err) => console.warn('users write note:', err));
      await setDoc(doc(db, 'usernames', newProfile.username), {
        username: newProfile.username,
        uid: uid,
        claimedAt: nowIso
      }).catch(() => {});

      confetti({
        particleCount: 90,
        spread: 80,
        origin: { y: 0.6 }
      });

      onRegistrationComplete(newProfile);
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        // User closed or cancelled the popup window
        console.info('Google registration popup closed by student.');
      } else if (err?.code === 'auth/popup-blocked') {
        setFormError('Registration popup was blocked by your browser. Please allow popups or register with Email/Password.');
      } else {
        console.error('Google registration error:', err);
        setFormError(err?.message || 'Google registration failed. Please try with email/password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-6 text-slate-100">
      <div className="max-w-xl w-full">
        
        {/* Department Branding Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
            <School className="w-3.5 h-3.5" /> College Student Portal
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Student Registration</h1>
          <p className="text-sm text-slate-400 mt-1">
            Create your account to access attendance tracking, statistics & live QR scanning
          </p>
        </div>

        {/* Account Creation Form */}
        <form onSubmit={handleCompleteRegistration} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-white">Create Account</h2>
                <p className="text-xs text-slate-400">Fill in your student details to activate your portal</p>
              </div>
            </div>
          </div>

          {/* Single Device Security Notice */}
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-100 text-xs">Single Device Security Binding</p>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Your account will be bound to this physical device ({getDeviceDescription()}). You can scan classroom QR codes from your main dashboard.
              </p>
            </div>
          </div>

          {/* 1-Click Google Activation Option */}
          <div>
            <button
              type="button"
              id="google-registration-btn"
              onClick={handleGoogleRegistration}
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-slate-950 hover:bg-slate-800/80 border border-slate-700 hover:border-slate-600 rounded-xl text-white text-xs font-semibold flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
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
              <span>Continue with Google Account</span>
            </button>

            <div className="flex items-center gap-3 my-3">
              <div className="flex-1 h-px bg-slate-800" />
              <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">Or Register with Email</span>
              <div className="flex-1 h-px bg-slate-800" />
            </div>
          </div>

          {/* Full Name Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Full Name <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                id="reg-full-name-input"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Mujtaba Alam"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </div>

          {/* Email Address Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Email Address <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                id="reg-email-input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. student@college.edu"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
          </div>

          {/* Roll Number, Semester & Section Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Roll / Student ID
              </label>
              <div className="relative">
                <Hash className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="reg-roll-number-input"
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g. ROLL-018"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Semester / Term
              </label>
              <div className="relative">
                <BookOpen className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="Semester 1">Semester 1</option>
                  <option value="Semester 2">Semester 2</option>
                  <option value="Semester 3">Semester 3</option>
                  <option value="Semester 4">Semester 4</option>
                  <option value="Semester 5">Semester 5</option>
                  <option value="Semester 6">Semester 6</option>
                  <option value="Semester 7">Semester 7</option>
                  <option value="Semester 8">Semester 8</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Class Section (A–M)
              </label>
              <div className="relative">
                <School className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <select
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  {['Section A', 'Section B', 'Section C', 'Section D', 'Section E', 'Section F', 'Section G', 'Section H', 'Section I', 'Section J', 'Section K', 'Section L', 'Section M'].map(sec => (
                    <option key={sec} value={sec}>{sec}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Password & Confirm Password Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Password (min. 6) <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="reg-password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Confirm Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="reg-confirm-password-input"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>
          </div>

          {formError && (
            <div className="p-3 bg-rose-950/50 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
              {formError.includes('already registered') && (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="shrink-0 px-3 py-1.5 bg-rose-900/50 hover:bg-rose-800/60 border border-rose-700/50 rounded-lg text-white font-medium transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>
          )}

          {/* Actions Bar */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onOpenLogin}
              className="text-xs font-medium text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
            >
              Already Registered? <span className="underline font-semibold">Sign In</span>
            </button>

            <button
              id="submit-registration-btn"
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-sm font-semibold rounded-xl shadow-lg hover:shadow-emerald-500/20 flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Create Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
