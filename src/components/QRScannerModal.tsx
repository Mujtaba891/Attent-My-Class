import React, { useState, useEffect, useRef } from 'react';
import { 
  X, QrCode, Camera, ShieldCheck, CheckCircle2, AlertCircle, 
  Clock, RefreshCw, Smartphone, Volume2, ShieldAlert
} from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import confetti from 'canvas-confetti';
import { 
  doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where, serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { UserProfile, AttendanceSession, AttendanceRecord } from '../types';
import { getOrCreateDeviceId, getDeviceDescription } from '../utils/device';
import { isDeviceRevoked, clearStudentSession } from '../utils/studentSecurity';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onAttendanceMarked: (record: AttendanceRecord) => void;
}

export interface DecodedQRPayload {
  app?: string;
  classId?: string;
  sessionId: string;
  date?: string;
  token?: string;
  validUntil?: number;
  [key: string]: any;
}

// Synthesize pleasant acoustic success chime via Web Audio API
function playSuccessChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const audioCtx = new AudioContextClass();
    const now = audioCtx.currentTime;

    const playTone = (freq: number, startTime: number, duration: number) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.25, startTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    // Uplifting triad: C5 (523.25Hz) -> E5 (659.25Hz) -> G5 (783.99Hz) -> C6 (1046.5Hz)
    playTone(523.25, now, 0.35);
    playTone(659.25, now + 0.09, 0.35);
    playTone(783.99, now + 0.18, 0.45);
    playTone(1046.5, now + 0.28, 0.6);
  } catch (e) {
    console.warn('Audio chime playback notice:', e);
  }
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  userProfile,
  onAttendanceMarked
}) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'token'>('camera');
  const [tokenInput, setTokenInput] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [successRecord, setSuccessRecord] = useState<AttendanceRecord | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerId = 'interactive-qr-reader';
  const startingPromiseRef = useRef<Promise<any> | null>(null);
  const isScanningBlockedRef = useRef<boolean>(false);

  // Initialize camera scanner when modal opens and camera tab is active
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setSuccessRecord(null);
      setErrorMessage(null);
      setStatusMessage(null);
      isScanningBlockedRef.current = false;
      return;
    }

    if (activeTab === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab]);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (startingPromiseRef.current) {
        await startingPromiseRef.current;
      }
      if (scannerRef.current) {
        try {
          await scannerRef.current.stop();
        } catch {
          // ignore
        }
      }

      const html5QrCode = new Html5Qrcode(scannerContainerId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false
      });
      scannerRef.current = html5QrCode;

      startingPromiseRef.current = html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 25,
          qrbox: { width: 300, height: 300 },
          disableFlip: true,
        },
        (decodedText) => {
          if (isScanningBlockedRef.current) return;
          isScanningBlockedRef.current = true;
          handleProcessQR(decodedText);
          stopCamera();
        },
        () => {
          // Frame read callback (ignore normal scanning ticks)
        }
      );

      await startingPromiseRef.current;
      startingPromiseRef.current = null;
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Camera start error:', err);
      startingPromiseRef.current = null;
      setIsCameraActive(false);
      
      const errMsg = err?.message || err?.toString() || '';
      if (errMsg.includes('aborted') || errMsg.includes('fetch') || errMsg.includes('starting')) {
        return;
      }
      
      setCameraError('Camera access unavailable. You can enter or paste the session code directly.');
      setActiveTab('token');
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
        console.warn('Camera stop error:', err);
      }
      scannerRef.current = null;
    }
    setIsCameraActive(false);
  };

  /**
   * Main QR Scanner & Live Firestore Verification Flow
   */
  const handleProcessQR = async (rawDecodedText: string) => {
    if (!rawDecodedText || !rawDecodedText.trim()) {
      setErrorMessage('Please scan or enter a valid QR code or token.');
      isScanningBlockedRef.current = false;
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setStatusMessage('Reading QR Payload...');

    try {
      const trimmed = rawDecodedText.trim();
      let payload: DecodedQRPayload | null = null;

      // -------------------------------------------------------------
      // 1. READ & PARSE Decoded QR Payload
      // -------------------------------------------------------------
      if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
        try {
          payload = JSON.parse(trimmed) as DecodedQRPayload;
        } catch {
          throw new Error('Invalid QR Code format');
        }
      } else {
        // Fallback for direct token code entry if manual code typed
        if (activeTab === 'token') {
          payload = {
            app: 'AttendMyClass',
            sessionId: trimmed,
            token: trimmed
          };
        } else {
          throw new Error('Invalid QR Code format');
        }
      }

      // Validate Payload format: If "app" !== "AttendMyClass" or missing "sessionId"
      if (!payload || payload.app !== 'AttendMyClass' || !payload.sessionId || !payload.sessionId.trim()) {
        throw new Error('Invalid QR Code format');
      }

      const { sessionId, classId, date: qrDate, token: qrToken, validUntil } = payload;
      const studentId = userProfile.id;

      // -------------------------------------------------------------
      // 3. SINGLE DEVICE LOCK CHECK (Anti-Proxy Security)
      // -------------------------------------------------------------
      setStatusMessage('Checking device hardware authorization...');
      const currentDeviceId = getOrCreateDeviceId();
      const currentDeviceModel = getDeviceDescription();

      // Query Firestore document students/{studentUid} (with fallback to users collection)
      const studentDocRef = doc(db, 'students', studentId);
      let studentSnap = await getDoc(studentDocRef).catch(() => null);
      if (!studentSnap || !studentSnap.exists()) {
        const userDocRef = doc(db, 'users', studentId);
        studentSnap = await getDoc(userDocRef).catch(() => null);
      }

      const studentData = studentSnap?.exists() ? (studentSnap.data() as any) : userProfile;

      // Check if device was revoked / unlinked
      if (isDeviceRevoked(studentData, currentDeviceId)) {
        await clearStudentSession();
        throw new Error('This device has been unlinked. Please use your primary registered device.');
      }

      // IF student.accountStatus === 'locked': Prevent scanning
      if (studentData?.accountStatus === 'locked' || userProfile.accountStatus === 'locked') {
        throw new Error('Account locked. Contact Faculty.');
      }

      // Check device binding
      const boundDeviceId = studentData?.boundDeviceId || studentData?.authorizedDeviceId || userProfile.boundDeviceId || userProfile.authorizedDeviceId;
      const isDeviceBound = Boolean(studentData?.isDeviceBound || boundDeviceId);

      if (isDeviceBound && boundDeviceId && boundDeviceId !== currentDeviceId) {
        // Create alert log in 'activityLogs' collection
        const logId = `log_${Date.now()}_${studentId}`;
        const logRef = doc(db, 'activityLogs', logId);
        await setDoc(logRef, {
          id: logId,
          type: 'device_mismatch',
          actorId: studentId,
          actorRole: 'student',
          studentId: studentId,
          studentName: studentData?.fullName || userProfile.fullName,
          rollNumber: studentData?.rollNumber || userProfile.rollNumber || '',
          attemptedDeviceId: currentDeviceId,
          boundDeviceId: boundDeviceId,
          deviceModel: currentDeviceModel,
          timestamp: new Date().toISOString(),
          message: `Unauthorized scan attempt from unbound device ${currentDeviceId}`
        }).catch((err) => {
          console.warn('Could not record activity log:', err);
        });

        // Flag mismatch on student profile
        const lockPayload = {
          lastMismatchDetectedAt: new Date().toISOString(),
          lastMismatchDetails: {
            attemptedDeviceId: currentDeviceId,
            attemptedDeviceModel: currentDeviceModel,
            detectedAt: new Date().toISOString()
          },
          updatedAt: new Date().toISOString()
        };
        await updateDoc(studentDocRef, lockPayload).catch(() => {});

        throw new Error('Device Mismatch! Attendance must be marked from your registered device.');
      }

      // First-time scan binding: If not bound yet, automatically register and bind this device
      if (!boundDeviceId) {
        const nowIso = new Date().toISOString();
        const bindPayload = {
          boundDeviceId: currentDeviceId,
          authorizedDeviceId: currentDeviceId,
          isDeviceBound: true,
          authorizedDeviceModel: currentDeviceModel,
          deviceInfo: currentDeviceModel,
          updatedAt: nowIso
        };
        await updateDoc(studentDocRef, bindPayload).catch(async () => {
          await setDoc(studentDocRef, bindPayload, { merge: true });
        });
      }

      // -------------------------------------------------------------
      // 2. REAL-TIME FIRESTORE VERIFICATION
      // -------------------------------------------------------------
      setStatusMessage('Verifying active session with Faculty...');

      // Step A: Query Firestore collection 'attendanceSessions' with document ID sessionId (or fallback query)
      let foundSessionDoc: any = null;
      let sessionData: any = null;

      const directSessionRef = doc(db, 'attendanceSessions', sessionId);
      const directSnap = await getDoc(directSessionRef).catch(() => null);

      if (directSnap && directSnap.exists()) {
        foundSessionDoc = directSnap;
        sessionData = directSnap.data();
      } else {
        // Fallback query where id == sessionId or sessionToken == sessionId
        const sessionsCol = collection(db, 'attendanceSessions');
        const q1 = query(sessionsCol, where('id', '==', sessionId));
        const qSnap1 = await getDocs(q1).catch(() => null);
        
        if (qSnap1 && !qSnap1.empty) {
          foundSessionDoc = qSnap1.docs[0];
          sessionData = foundSessionDoc.data();
        } else {
          // Fallback check in 'sessions' collection
          const legacySessionRef = doc(db, 'sessions', sessionId);
          const legacySnap = await getDoc(legacySessionRef).catch(() => null);
          if (legacySnap && legacySnap.exists()) {
            foundSessionDoc = legacySnap;
            sessionData = legacySnap.data();
          } else {
            const qLegacy = query(collection(db, 'sessions'), where('sessionToken', '==', qrToken || sessionId));
            const qSnapLegacy = await getDocs(qLegacy).catch(() => null);
            if (qSnapLegacy && !qSnapLegacy.empty) {
              foundSessionDoc = qSnapLegacy.docs[0];
              sessionData = foundSessionDoc.data();
            }
          }
        }
      }

      // Step B: Check if session document exists
      if (!sessionData) {
        throw new Error('No active attendance session found in Firestore for this class. Ask teacher to launch session.');
      }

      // Step C: Check Session Status & Time Window
      const isSessionActive = sessionData.status === 'active' || 
        (sessionData.status === undefined && sessionData.isActive === true);

      if (!isSessionActive) {
        throw new Error('Session is currently closed by Faculty.');
      }

      const nowEpoch = Date.now();
      // Check session.endEpoch
      if (sessionData.endEpoch && typeof sessionData.endEpoch === 'number' && nowEpoch > sessionData.endEpoch) {
        throw new Error('Attendance session time window has expired.');
      }
      // Check qrPayload.validUntil
      if (validUntil && typeof validUntil === 'number' && nowEpoch > validUntil) {
        throw new Error('Attendance session time window has expired.');
      }
      // Check sessionData.validUntil
      if (sessionData.validUntil && typeof sessionData.validUntil === 'number' && nowEpoch > sessionData.validUntil) {
        throw new Error('Attendance session time window has expired.');
      }

      // Step D: Validate Token (Anti-Proxy Check)
      const firestoreToken = sessionData.token || sessionData.sessionToken || sessionData.currentToken;
      if (qrToken && firestoreToken) {
        if (qrToken !== firestoreToken) {
          throw new Error('QR Code expired! Scan the updated QR displayed on screen.');
        }
      }

      // -------------------------------------------------------------
      // 4. MARK ATTENDANCE IN FIRESTORE
      // -------------------------------------------------------------
      setStatusMessage('Marking attendance in Firestore...');
      const recordDocId = `${sessionId}_${studentId}`;
      const nowIso = new Date().toISOString();
      const attendanceDate = sessionData.date || qrDate || nowIso.split('T')[0];

      const newAttendanceRecord: AttendanceRecord = {
        id: recordDocId,
        sessionId: sessionId,
        classId: sessionData.classId || classId || '',
        studentId: studentId,
        studentUid: studentId,
        studentName: studentData?.fullName || userProfile.fullName,
        rollNumber: studentData?.rollNumber || userProfile.rollNumber || '',
        studentRollNumber: studentData?.rollNumber || userProfile.rollNumber || '',
        date: attendanceDate,
        status: 'present',
        method: 'qr_scan',
        verificationMethod: 'QR_SCAN',
        scannedToken: qrToken || '',
        deviceId: currentDeviceId,
        markedAt: nowIso,
        updatedAt: nowIso,
        timestamp: nowIso,
        exactServerTime: serverTimestamp(),
        subject: sessionData.subject || userProfile.mdc || userProfile.major || 'Class Lecture'
      };

      // Write to Firestore collection 'attendance' with doc ID: `${sessionId}_${studentId}`
      const attendanceRef = doc(db, 'attendance', recordDocId);
      await setDoc(attendanceRef, newAttendanceRecord);

      // Play success chime sound & launch celebratory confetti
      playSuccessChime();
      confetti({
        particleCount: 120,
        spread: 90,
        origin: { y: 0.45 },
        colors: ['#10b981', '#059669', '#34d399', '#6ee7b7', '#38bdf8']
      });

      setSuccessRecord(newAttendanceRecord);
      setStatusMessage('Attendance Marked Present Successfully!');
      onAttendanceMarked(newAttendanceRecord);

    } catch (err: any) {
      console.warn('QR Verification error:', err);
      const msg = err?.message || 'Failed to mark attendance. Please check network connection.';
      setErrorMessage(msg);
      isScanningBlockedRef.current = false;
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden text-slate-100">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">Live Attendance Scanner</h2>
              <p className="text-xs text-slate-400">Live Anti-Proxy Firestore Verification</p>
            </div>
          </div>
          <button
            id="close-qr-scanner-btn"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success View Screen */}
        {successRecord ? (
          <div className="py-6 flex flex-col items-center text-center space-y-4 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border-2 border-emerald-500 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-950/50 animate-bounce">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-emerald-300">
                Attendance Marked Present Successfully!
              </h3>
              <p className="text-xs text-slate-400">
                Your presence has been securely verified and written to Firestore.
              </p>
            </div>

            <div className="w-full bg-slate-950/90 border border-emerald-500/30 rounded-xl p-4 text-xs text-left space-y-2 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Subject:</span>
                <span className="text-emerald-400 font-semibold">{successRecord.subject}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Student:</span>
                <span className="text-slate-200">{successRecord.studentName} ({successRecord.rollNumber || 'Enrolled'})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Verified Time:</span>
                <span className="text-slate-200">
                  {new Date(successRecord.markedAt || successRecord.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Method:</span>
                <span className="text-emerald-300 uppercase">QR SCAN (ANTI-PROXY PASS)</span>
              </div>
            </div>

            <button
              id="confirm-attendance-success-btn"
              onClick={onClose}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl transition-all shadow-md cursor-pointer"
            >
              Done & Return to Dashboard
            </button>
          </div>
        ) : (
          <>
            {/* Tab Selection */}
            <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 my-4 text-xs font-semibold">
              <button
                id="camera-scanner-tab"
                onClick={() => setActiveTab('camera')}
                className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'camera'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Camera className="w-4 h-4" />
                <span>Camera Scanner</span>
              </button>
              <button
                id="token-scanner-tab"
                onClick={() => setActiveTab('token')}
                className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'token'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>Enter JSON Payload</span>
              </button>
            </div>

            {/* Camera Scanner View */}
            {activeTab === 'camera' && (
              <div className="space-y-3">
                <div className="relative bg-slate-950 rounded-xl overflow-hidden border border-slate-800 min-h-[260px] flex items-center justify-center">
                  <div id={scannerContainerId} className="w-full max-w-[280px]" />
                  
                  {!isCameraActive && !cameraError && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-slate-400 text-xs">
                      <RefreshCw className="w-6 h-6 animate-spin text-emerald-400 mb-2" />
                      <span>Initializing Camera...</span>
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-center text-slate-400">
                  Point camera directly at the dynamic QR code displayed on the classroom screen.
                </p>
              </div>
            )}

            {/* Manual Payload / Token Entry */}
            {activeTab === 'token' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Decoded QR JSON / Session Token
                  </label>
                  <textarea
                    id="manual-qr-payload-input"
                    rows={4}
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder='{"app":"AttendMyClass","classId":"core_class","sessionId":"CLASS-2026-08-23","token":"XYZ","validUntil":1787500000000}'
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <button
                  id="submit-qr-payload-btn"
                  onClick={() => handleProcessQR(tokenInput)}
                  disabled={isProcessing || !tokenInput.trim()}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verifying with Firestore...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Verify & Mark Present</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Status / Error Alerts */}
            {statusMessage && !errorMessage && (
              <div className="mt-3 p-3 bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-semibold rounded-xl flex items-center gap-2 animate-in fade-in">
                <RefreshCw className="w-4 h-4 animate-spin shrink-0 text-emerald-400" />
                <span>{statusMessage}</span>
              </div>
            )}

            {errorMessage && (
              <div className="mt-3 p-3 bg-rose-950/70 border border-rose-800 text-rose-300 text-xs font-medium rounded-xl flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                <div className="flex-1">
                  <span className="font-semibold block mb-0.5">Verification Error</span>
                  <span>{errorMessage}</span>
                </div>
              </div>
            )}

            {/* Security Footer Notice */}
            <div className="mt-4 flex items-center justify-between text-[10px] text-slate-400 pt-2.5 border-t border-slate-800">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Single Device Security Enforced
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" /> Real-Time Anti-Proxy Check
              </span>
            </div>
          </>
        )}

      </div>
    </div>
  );
};

