import React, { useState, useEffect, useRef } from 'react';
import { 
  X, QrCode, Camera, ShieldCheck, CheckCircle2, AlertCircle, 
  Sparkles, Clock, RefreshCw, Smartphone
} from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import confetti from 'canvas-confetti';
import { doc, getDoc, setDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase/config';
import { UserProfile, AttendanceSession, AttendanceRecord } from '../types';
import { getOrCreateDeviceId, getDeviceDescription } from '../utils/device';
import { checkAttendanceWindowStatus } from '../utils/attendance';

import { extractClassroomToken, parseSessionFromQR } from '../utils/qrParser';
import { verifyStudentDeviceBeforeScan } from '../utils/studentSecurity';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  onAttendanceMarked: (record: AttendanceRecord) => void;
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

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerId = 'interactive-qr-reader';

  const startingPromiseRef = useRef<Promise<any> | null>(null);

  // Initialize camera scanner when tab is camera
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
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

      // Check camera permission
      const html5QrCode = new Html5Qrcode(scannerContainerId, {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false
      });
      scannerRef.current = html5QrCode;

      startingPromiseRef.current = html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 30, // Dramatically increase frame rate for millisecond detection
          qrbox: { width: 350, height: 350 }, // Give a massive target area so students don't have to perfectly align
          disableFlip: true, // Speeds up processing significantly by not checking mirrored frames
        },
        (decodedText) => {
          handleProcessQRToken(decodedText);
          stopCamera();
        },
        () => {
          // Frame read callback (ignore normal scan frames)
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
      // If it's an abort error (user closed modal while starting), ignore it
      if (errMsg.includes('aborted') || errMsg.includes('fetch') || errMsg.includes('starting')) {
        return;
      }
      
      setCameraError('Camera access not permitted or unavailable in current frame. Please use session token entry.');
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

  const handleProcessQRToken = async (rawToken: string) => {
    if (!rawToken || !rawToken.trim()) {
      setErrorMessage('Please scan or enter a valid session token.');
      return;
    }

    const cleanToken = extractClassroomToken(rawToken);
    setIsProcessing(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      // 1. Verify Device Binding & Hardware Fingerprint Guard
      const currentDeviceId = getOrCreateDeviceId();
      const currentDeviceModel = getDeviceDescription();
      await verifyStudentDeviceBeforeScan(userProfile.id, currentDeviceId, currentDeviceModel);

      // 2. Fetch session matching token from Firestore attendanceSessions / sessions
      let foundSession: AttendanceSession | null = null;
      
      const attRef = collection(db, 'attendanceSessions');
      const qAtt = query(attRef, where('sessionToken', '==', cleanToken));
      const attSnap = await getDocs(qAtt).catch(() => null);

      if (attSnap && !attSnap.empty) {
        attSnap.forEach(d => {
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

      if (!foundSession) {
        const sessionsRef = collection(db, 'sessions');
        const q = query(sessionsRef, where('sessionToken', '==', cleanToken));
        const querySnap = await getDocs(q).catch(() => null);

        if (querySnap && !querySnap.empty) {
          querySnap.forEach(d => {
            foundSession = d.data() as AttendanceSession;
          });
        }
      }

      // If QR itself is an encoded JSON session payload
      if (!foundSession) {
        foundSession = parseSessionFromQR(rawToken);
      }

      const session = foundSession;
      if (!session) {
        setErrorMessage('Invalid QR Code: No matching active attendance session found in Firestore.');
        setIsProcessing(false);
        if (scannerRef.current) scannerRef.current.resume();
        return;
      }

      // 3. Verify Attendance Window (10:00 AM – 10:40 AM)
      const windowCheck = checkAttendanceWindowStatus(session);
      if (windowCheck.status === 'BEFORE') {
        setErrorMessage(windowCheck.message);
        setIsProcessing(false);
        return;
      }
      if (windowCheck.status === 'CLOSED') {
        setErrorMessage(windowCheck.message);
        setIsProcessing(false);
        return;
      }

      // 4. Duplicate Check: Has student already marked attendance for this session?
      const recordId = `${session.id}_${userProfile.id}`;
      const existingRecordDoc = await getDoc(doc(db, 'attendance', recordId));

      if (existingRecordDoc.exists()) {
        const existingData = existingRecordDoc.data() as AttendanceRecord;
        if (existingData.status === 'Present' || existingData.status === 'present') {
          setStatusMessage(`Already Marked Present at ${new Date(existingData.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
          setTimeout(() => {
            onClose();
          }, 1800);
          setIsProcessing(false);
          return;
        }
      }

      // 5. Authoritatively Mark Present (with exact server time)
      setStatusMessage('Verifying Session & Marking Present...');
      const nowIso = new Date().toISOString();
      const newRecord: AttendanceRecord = {
        id: recordId,
        sessionId: session.id,
        studentUid: userProfile.id,
        studentId: userProfile.id,
        studentName: userProfile.fullName,
        subject: session.subject || userProfile.mdc || userProfile.major || 'Class Lecture',
        date: session.date,
        status: 'present',
        method: 'qr_scan',
        verificationMethod: 'QR_SCAN',
        timestamp: nowIso,
        exactServerTime: serverTimestamp(),
        deviceId: currentDeviceId
      };

      await setDoc(doc(db, 'attendance', recordId), newRecord);

      // Trigger Confetti Celebration
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.5 }
      });

      setStatusMessage('Attendance successfully verified & marked Present!');
      onAttendanceMarked(newRecord);

      setTimeout(() => {
        onClose();
      }, 1500);

    } catch (err: any) {
      if (err?.message?.includes('unlinked') || err?.message?.includes('Hardware mismatch') || err?.message?.includes('Account locked')) {
        console.warn('Scan security guard:', err.message);
      } else {
        console.error('Scan error:', err);
      }
      setErrorMessage(err?.message || 'Failed to mark attendance. Please check network connection.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Daily Geology Attendance Scan</h2>
              <p className="text-xs text-slate-400">10:00 AM – 10:40 AM Window Verification</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection (Camera vs Token Input) */}
        <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 my-4 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('camera')}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'camera'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Camera Scanner</span>
          </button>
          <button
            onClick={() => setActiveTab('token')}
            className={`py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'token'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Enter Session Code</span>
          </button>
        </div>

        {/* Camera Scanner Tab */}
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
              Point your camera at the classroom projector screen containing today's QR code.
            </p>
          </div>
        )}

        {/* Manual / Session Token Tab */}
        {activeTab === 'token' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                Classroom QR Session Token
              </label>
              <input
                id="modal-qr-token-input"
                type="text"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="e.g. GEO-SESSION-20260819-A7X9K"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-sm font-mono text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              id="submit-qr-token-btn"
              onClick={() => handleProcessQRToken(tokenInput)}
              disabled={isProcessing}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Session & Marking Present...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Verify Code & Mark Attendance</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Status / Error Alerts */}
        {statusMessage && (
          <div className="mt-3 p-3 bg-emerald-950/70 border border-emerald-500 text-emerald-300 text-xs font-semibold rounded-xl flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-3 p-3 bg-rose-950/60 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Security Footer Notice */}
        <div className="mt-4 flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-800">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-400" /> Authorized Device Verification
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" /> Active 10:00 – 10:40 AM
          </span>
        </div>

      </div>
    </div>
  );
};
