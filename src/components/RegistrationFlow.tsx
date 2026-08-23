import React, { useState, useEffect, useRef } from 'react';
import { 
  Compass, QrCode, User, Mail, Lock, ShieldCheck, ArrowRight, 
  CheckCircle2, AlertCircle, Sparkles, School, Camera, Check, RefreshCw,
  Video, VideoOff, SwitchCamera, Hash, UserPlus
} from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signInAnonymously 
} from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, query, where } from 'firebase/firestore';
import confetti from 'canvas-confetti';
import { auth, db } from '../firebase/config';
import { AttendanceSession, UserProfile } from '../types';
import { getOrCreateDeviceId, getDeviceDescription } from '../utils/device';
import { extractClassroomToken, parseSessionFromQR } from '../utils/qrParser';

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
  // 2-Step Onboarding: Step 1 = Scan Classroom QR, Step 2 = Enter Name, Email & Password
  const [step, setStep] = useState<number>(1);
  
  // Step 1: Camera Scanner & Session Validation
  const [validatedSession, setValidatedSession] = useState<AttendanceSession | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [isValidatingQR, setIsValidatingQR] = useState<boolean>(false);
  const [isCameraRunning, setIsCameraRunning] = useState<boolean>(false);
  const [cameraPermissionError, setCameraPermissionError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const startingPromiseRef = useRef<Promise<any> | null>(null);
  const scannerContainerId = 'registration-qr-reader';

  // Step 2: Account Creation Inputs
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [rollNumber, setRollNumber] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Camera scanner lifecycle for Step 1
  useEffect(() => {
    if (step === 1) {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [step, facingMode]);

  const startCamera = async () => {
    setCameraPermissionError(null);
    setQrError(null);

    try {
      if (startingPromiseRef.current) {
        await startingPromiseRef.current;
      }
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
        } catch {
          // ignore
        }
      }

      // Small delay to ensure DOM element is mounted
      await new Promise(r => setTimeout(r, 150));

      const readerElement = document.getElementById(scannerContainerId);
      if (!readerElement) return;

      const html5QrCode = new Html5Qrcode(scannerContainerId);
      scannerRef.current = html5QrCode;

      startingPromiseRef.current = html5QrCode.start(
        { facingMode: facingMode },
        {
          fps: 15,
          qrbox: { width: 220, height: 220 },
          aspectRatio: 1.0
        },
        async (decodedText) => {
          // Successfully scanned QR Code
          const success = await handleValidateQR(decodedText);
          if (success) {
            await stopCamera();
          }
        },
        () => {
          // Continuous frame scan
        }
      );
      
      await startingPromiseRef.current;
      startingPromiseRef.current = null;
      setIsCameraRunning(true);
    } catch (err: any) {
      console.warn('Registration camera start notice:', err);
      startingPromiseRef.current = null;
      setIsCameraRunning(false);
      setCameraPermissionError(
        'Camera permission was not granted or video device is unavailable in this view.'
      );
    }
  };

  const stopCamera = async () => {
    if (startingPromiseRef.current) {
      try {
        await startingPromiseRef.current;
      } catch {
        // ignore
      }
      startingPromiseRef.current = null;
    }

    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch (err) {
        console.warn('Registration camera stop notice:', err);
      }
      scannerRef.current = null;
    }
    setIsCameraRunning(false);
  };

  const toggleFacingMode = () => {
    setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
  };

  // Validate QR Code scanned from camera
  const handleValidateQR = async (tokenToTest: string): Promise<boolean> => {
    if (!tokenToTest || !tokenToTest.trim()) {
      setQrError('No QR code detected. Please point your camera at the classroom projector screen.');
      return false;
    }

    const cleanToken = extractClassroomToken(tokenToTest);
    setIsValidatingQR(true);
    setQrError(null);

    try {
      // 1. Check in Firestore attendanceSessions by sessionToken
      let foundSession: AttendanceSession | null = null;
      
      const sessionsRef = collection(db, 'attendanceSessions');
      const q = query(sessionsRef, where('sessionToken', '==', cleanToken));
      const querySnap = await getDocs(q).catch(() => null);

      if (querySnap && !querySnap.empty) {
        querySnap.forEach(d => {
          foundSession = d.data() as AttendanceSession;
        });
      }

      // Check attendanceSessions doc by ID
      if (!foundSession) {
        const directDoc = await getDoc(doc(db, 'attendanceSessions', cleanToken)).catch(() => null);
        if (directDoc && directDoc.exists()) {
          foundSession = directDoc.data() as AttendanceSession;
        }
      }

      // Check legacy sessions collection
      if (!foundSession) {
        const altRef = collection(db, 'sessions');
        const qAlt = query(altRef, where('sessionToken', '==', cleanToken));
        const altSnap = await getDocs(qAlt).catch(() => null);
        if (altSnap && !altSnap.empty) {
          altSnap.forEach(d => {
            foundSession = d.data() as AttendanceSession;
          });
        }
      }

      // Check if the QR code itself is a structured JSON with session details
      if (!foundSession) {
        foundSession = parseSessionFromQR(tokenToTest);
      }

      if (!foundSession) {
        setQrError('Invalid QR Code: No active classroom lecture session found for this token in Firestore.');
        return false;
      }

      setValidatedSession(foundSession);
      setStep(2);
      return true;
    } catch (err) {
      console.warn('QR verification error:', err);
      setQrError('Unable to verify QR token with Firestore. Please check your network connection.');
      return false;
    } finally {
      setIsValidatingQR(false);
    }
  };

  // Final Registration Submission (Name, Email, Password)
  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatedSession) return;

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
      // 1. Create Firebase Auth user with fallback if email/password provider is not enabled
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
          // Gracefully fallback to anonymous auth or deterministic client UID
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
        semester: 'Semester 1',
        section: 'Section A',
        major: '',
        minor: '',
        mdc: validatedSession.subject || 'Multidisciplinary Course',
        skills: '',
        vac1: '',
        vac2: '',
        aec: '',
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

      // 3. Save User Profile in Firestore (both 'students' and 'users' for fast indexing)
      await setDoc(doc(db, 'students', uid), newProfile).catch((err) => console.warn('students doc write note:', err));
      await setDoc(doc(db, 'users', uid), newProfile).catch((err) => console.warn('users doc write note:', err));

      // 4. Claim username
      await setDoc(doc(db, 'usernames', username), {
        username: username,
        uid: uid,
        claimedAt: nowIso
      }).catch(() => {});

      // 5. Record Today's Attendance as "Present" for the scanned session
      const recordId = `${validatedSession.id}_${uid}`;
      await setDoc(doc(db, 'attendance', recordId), {
        id: recordId,
        sessionId: validatedSession.id,
        studentUid: uid,
        studentId: uid,
        studentName: trimmedName,
        subject: validatedSession.subject || 'Class Lecture',
        date: validatedSession.date,
        status: 'Present',
        verificationMethod: 'QR_SCAN',
        timestamp: nowIso,
        deviceId: deviceId
      }).catch((err) => console.warn('attendance write note:', err));

      // 6. Trigger celebratory confetti
      confetti({
        particleCount: 80,
        spread: 70,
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
    if (!validatedSession) return;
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
        semester: 'Semester 1',
        section: 'Section A',
        major: '',
        minor: '',
        mdc: validatedSession.subject || 'Multidisciplinary Course',
        skills: '',
        vac1: '',
        vac2: '',
        aec: '',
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

      const recordId = `${validatedSession.id}_${uid}`;
      await setDoc(doc(db, 'attendance', recordId), {
        id: recordId,
        sessionId: validatedSession.id,
        studentUid: uid,
        studentId: uid,
        studentName: studentName,
        subject: validatedSession.subject || 'Class Lecture',
        date: validatedSession.date,
        status: 'Present',
        verificationMethod: 'QR_SCAN',
        timestamp: nowIso,
        deviceId: deviceId
      }).catch((err) => console.warn('attendance write note:', err));

      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });

      onRegistrationComplete(newProfile);
    } catch (err: any) {
      console.error('Google registration error:', err);
      if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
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
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Attend My Class Registration</h1>
          <p className="text-sm text-slate-400 mt-1">
            First-time account activation via daily classroom QR code
          </p>
        </div>

        {/* 2-Step Progression Indicators */}
        <div className="grid grid-cols-2 gap-3 mb-6 max-w-sm mx-auto">
          {[
            { num: 1, label: '1. Scan Classroom QR' },
            { num: 2, label: '2. Create Account' }
          ].map(s => (
            <div key={s.num} className="flex flex-col items-center text-center">
              <div 
                className={`w-full py-2 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold transition-all ${
                  step === s.num 
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20 ring-1 ring-emerald-400 font-bold' 
                    : step > s.num 
                    ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40' 
                    : 'bg-slate-900 border border-slate-800 text-slate-400'
                }`}
              >
                {step > s.num ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <span className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center ${step === s.num ? 'bg-slate-950 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                    {s.num}
                  </span>
                )}
                <span>{s.label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* STEP 1: SCAN DAILY QR (CAMERA ONLY) */}
        {step === 1 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">Step 1: Scan Classroom QR</h2>
                <p className="text-xs text-slate-400">Point your camera at the daily projector QR code</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Live Camera Viewport Container */}
              <div className="relative bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-inner flex flex-col items-center justify-center min-h-[290px]">
                
                {/* HTML5 QR Code Mount Node */}
                <div 
                  id={scannerContainerId} 
                  className="w-full h-full max-w-sm rounded-xl overflow-hidden [&_video]:w-full [&_video]:h-auto [&_video]:rounded-xl [&_video]:object-cover"
                />

                {/* Camera Running Visual Scan Reticle Overlay */}
                {isCameraRunning && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center p-6">
                    <div className="relative w-52 h-52 border-2 border-emerald-500/70 rounded-2xl shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center justify-center">
                      {/* Corner Reticles */}
                      <div className="absolute -top-1 -left-1 w-5 h-5 border-t-3 border-l-3 border-emerald-400 rounded-tl-lg" />
                      <div className="absolute -top-1 -right-1 w-5 h-5 border-t-3 border-r-3 border-emerald-400 rounded-tr-lg" />
                      <div className="absolute -bottom-1 -left-1 w-5 h-5 border-b-3 border-l-3 border-emerald-400 rounded-bl-lg" />
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b-3 border-r-3 border-emerald-400 rounded-br-lg" />
                      
                      {/* Animated Laser Scanning Line */}
                      <div className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-[0_0_8px_#34d399] animate-bounce" />
                    </div>
                    <p className="mt-4 px-3.5 py-1 bg-slate-900/90 backdrop-blur border border-slate-700/80 rounded-full text-[11px] font-medium text-emerald-300">
                      Align classroom projector QR inside the frame
                    </p>
                  </div>
                )}

                {/* Camera Permission / Unavailable State */}
                {!isCameraRunning && (
                  <div className="p-6 text-center max-w-sm mx-auto flex flex-col items-center">
                    <div className="w-14 h-14 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center text-emerald-400 mb-3 shadow-md">
                      <Camera className="w-7 h-7" />
                    </div>
                    <h4 className="text-sm font-semibold text-slate-200">Classroom Optical Scanner</h4>
                    <p className="text-xs text-slate-400 mt-1 mb-4">
                      Camera stream is ready. Allow browser camera permission to scan classroom QR code.
                    </p>

                    <button
                      id="start-camera-stream-btn"
                      type="button"
                      onClick={() => startCamera()}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                    >
                      <Video className="w-4 h-4" />
                      <span>Start Camera Stream</span>
                    </button>

                    {cameraPermissionError && (
                      <div className="mt-4 p-2.5 bg-amber-950/40 border border-amber-800/60 rounded-xl text-[11px] text-amber-300 text-left flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                        <span>{cameraPermissionError}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Camera Controls Bar (Flip camera & stop) */}
              {isCameraRunning && (
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={toggleFacingMode}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700/60"
                  >
                    <SwitchCamera className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Flip ({facingMode === 'environment' ? 'Back' : 'Front'})</span>
                  </button>

                  <button
                    type="button"
                    onClick={stopCamera}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700/60"
                  >
                    <VideoOff className="w-3.5 h-3.5 text-rose-400" />
                    <span>Stop Camera</span>
                  </button>
                </div>
              )}

              {qrError && (
                <div className="p-3 bg-rose-950/50 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{qrError}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: ENTER NAME, EMAIL & PASSWORD TO CREATE ACCOUNT */}
        {step === 2 && (
          <form onSubmit={handleCompleteRegistration} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-3 sm:space-y-4">
            <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-semibold text-white">Step 2: Create Account</h2>
                  <p className="text-[10px] sm:text-xs text-slate-400">Enter your student details to activate your portal</p>
                </div>
              </div>

              {/* Scanned Badge */}
              <div className="hidden sm:flex px-2.5 py-1 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 rounded-lg text-xs font-mono items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>QR Verified</span>
              </div>
            </div>

            {/* Single Device Security Notice */}
            <div className="p-2 sm:p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-start gap-2.5 text-xs text-slate-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-100 text-[11px] sm:text-xs">Single Device Security Binding</p>
                <p className="text-slate-400 text-[10px] sm:text-[11px] mt-0.5">
                  This account will be permanently bound to this physical device ({getDeviceDescription()}).
                </p>
              </div>
            </div>

            {/* Quick 1-Click Google Activation Option */}
            <div className="pt-1">
              <button
                type="button"
                id="google-registration-btn"
                onClick={handleGoogleRegistration}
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
              <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 mb-1 sm:mb-1.5">
                Full Name <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 sm:left-3.5 top-2.5 sm:top-3" />
                <input
                  id="reg-full-name-input"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Mujtaba Alam"
                  className="w-full pl-8 sm:pl-10 pr-3 sm:pr-3.5 py-2 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-[11px] sm:text-sm text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            {/* Email Address Input */}
            <div>
              <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 mb-1 sm:mb-1.5">
                Email Address <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 sm:left-3.5 top-2.5 sm:top-3" />
                <input
                  id="reg-email-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. student@college.edu"
                  className="w-full pl-8 sm:pl-10 pr-3 sm:pr-3.5 py-2 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-[11px] sm:text-sm text-white focus:outline-none focus:border-emerald-500"
                  required
                />
              </div>
            </div>

            {/* Roll Number / Student ID (Optional) */}
            <div>
              <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 mb-1 sm:mb-1.5">
                Roll Number / Student ID <span className="text-slate-500 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 sm:left-3.5 top-2.5 sm:top-3" />
                <input
                  id="reg-roll-number-input"
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  placeholder="e.g. GEO-2024-018"
                  className="w-full pl-8 sm:pl-10 pr-3 sm:pr-3.5 py-2 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-[11px] sm:text-sm text-white focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>
            </div>

            {/* Password & Confirm Password Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 pt-1">
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 mb-1 sm:mb-1.5">
                  Password (min. 6) <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 sm:left-3.5 top-2.5 sm:top-3" />
                  <input
                    id="reg-password-input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-8 sm:pl-10 pr-3 sm:pr-3.5 py-2 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-[11px] sm:text-sm text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 mb-1 sm:mb-1.5">
                  Confirm Password <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-3 sm:left-3.5 top-2.5 sm:top-3" />
                  <input
                    id="reg-confirm-password-input"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-8 sm:pl-10 pr-3 sm:pr-3.5 py-2 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-[11px] sm:text-sm text-white focus:outline-none focus:border-emerald-500"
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
                onClick={() => setStep(1)}
                className="px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                ← Scan Different QR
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
                    <span>Creating & Marking Present...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Create Account & Mark Present</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

      </div>
    </div>
  );
};
