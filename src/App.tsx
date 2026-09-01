import React, { useState, useEffect, useMemo } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { 
  collection, doc, getDoc, getDocs, onSnapshot, query, where, updateDoc 
} from 'firebase/firestore';
import { auth, db } from './firebase/config';
import { 
  UserProfile, AttendanceSession, AttendanceRecord, CorrectionRequest, 
  NotificationItem, AttendanceStats, TeacherProfile, SubjectAttendanceSummary 
} from './types';
import { getOrCreateDeviceId, getDeviceDescription } from './utils/device';
import { 
  calculateAttendanceStats, 
  calculateSubjectAttendanceStats,
  getEnrolledSubjects,
  resolveSubjectNameForSession,
  findTeacherDetailsForSubject,
  cleanInstructorName
} from './utils/attendance';
import { isDeviceRevoked, clearStudentSession } from './utils/studentSecurity';
import { updateTimetableFromFirestore } from './data/timetableData';

import { Navbar } from './components/Navbar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileSidebarDrawer } from './components/MobileSidebarDrawer';
import { RegistrationFlow } from './components/RegistrationFlow';
import { LockedAccountScreen } from './components/LockedAccountScreen';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { CorrectionRequestsView } from './components/CorrectionRequestsView';
import { ProfileView } from './components/ProfileView';
import { QRScannerModal } from './components/QRScannerModal';
import { NotificationsModal } from './components/NotificationsModal';
import { StudentLoginModal } from './components/StudentLoginModal';
import { RevokedDeviceLogoutModal } from './components/RevokedDeviceLogoutModal';
import { AcademicHolidaysModal } from './components/AcademicHolidaysModal';
import { useStudentDeviceSecurity } from './hooks/useStudentDeviceSecurity';
import { useHolidays } from './hooks/useHolidays';
import { QrCode, RefreshCw, KeyRound } from 'lucide-react';

export default function App() {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAccountLocked, setIsAccountLocked] = useState<boolean>(false);
  const [lockedReason, setLockedReason] = useState<string>('');

  // Academic Holidays state
  const { holidays, todayHoliday } = useHolidays();
  const [isHolidaysModalOpen, setIsHolidaysModalOpen] = useState<boolean>(false);

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [historySubjectFilter, setHistorySubjectFilter] = useState<string>('ALL');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  // App state - clean real sessions only from Firestore
  const [sessions, setSessions] = useState<AttendanceSession[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [correctionRequests, setCorrectionRequests] = useState<CorrectionRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Modals
  const [isQRScannerOpen, setIsQRScannerOpen] = useState<boolean>(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState<boolean>(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState<boolean>(false);
  const [preFillCorrectionSession, setPreFillCorrectionSession] = useState<AttendanceSession | null>(null);
  const [revocationNotice, setRevocationNotice] = useState<string | null>(null);

  const currentDeviceId = getOrCreateDeviceId();
  const { isDeviceRevoked: isHookRevoked, revokeMessage: hookRevokeMessage } = useStudentDeviceSecurity(
    userProfile?.id || auth.currentUser?.uid,
    currentDeviceId
  );

  // Handle PWA Manifest Shortcuts (e.g. /?action=scan, /?tab=history)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const action = params.get('action');
      const tab = params.get('tab');

      if (action === 'scan') {
        setIsQRScannerOpen(true);
      }
      if (tab && ['dashboard', 'history', 'requests', 'profile'].includes(tab)) {
        setActiveTab(tab);
      }
    } catch (e) {
      console.warn('URL shortcut parsing notice:', e);
    }
  }, []);

  const handleLoggedOut = () => {
    setUserProfile(null);
    setIsAccountLocked(false);
    setRevocationNotice(null);
  };

  // Network listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Initialize DB and listen for Auth state
  useEffect(() => {
    let unsubscribeStudentDoc: (() => void) | null = null;
    let unsubscribeUserDoc: (() => void) | null = null;
    let unsubscribeRecords: (() => void) | null = null;
    let unsubscribeRequests: (() => void) | null = null;
    let unsubscribeNotifs: (() => void) | null = null;
    let unsubscribeSessions: (() => void) | null = null;
    let unsubscribeAltSessions: (() => void) | null = null;
    let unsubscribeAdmins: (() => void) | null = null;

    // Safety timeout: Ensure loading spinner never hangs indefinitely
    const safetyTimer = setTimeout(() => {
      setIsLoading(false);
    }, 1500);

    // Real-time listener for admins / teachers from Firestore
    try {
      const adminsRef = collection(db, 'admins');
      unsubscribeAdmins = onSnapshot(adminsRef, (snapshot) => {
        const list: TeacherProfile[] = [];
        snapshot.forEach(d => {
          const data = d.data();
          list.push({
            uid: d.id,
            name: data.name || data.fullName || 'Faculty Member',
            email: data.email,
            phone: data.phone,
            department: data.department,
            designation: data.designation,
            officeLocation: data.officeLocation || data.room || data.assignedRoom,
            assignedClass: data.assignedClass || data.classId,
            assignedRoom: data.assignedRoom || data.room || data.officeLocation,
            assignedSubject: data.assignedSubject || data.subject,
            assignedSubjectType: data.assignedSubjectType || data.subjectType,
            assignments: data.assignments || [],
            role: data.role || 'teacher',
            avatarUrl: data.avatarUrl || data.photoUrl,
            bio: data.bio
          });
        });
        setTeachers(list);
      }, (err) => {
        console.warn('Admins snapshot notice:', err);
      });
    } catch (err) {
      console.warn('Admins listener error:', err);
    }

    // Real-time listener for attendance sessions from Firestore (attendanceSessions / sessions)
    try {
      const sessionsRef = collection(db, 'attendanceSessions');
      unsubscribeSessions = onSnapshot(sessionsRef, (snapshot) => {
        const list: AttendanceSession[] = [];
        snapshot.forEach(d => {
          const data = d.data();
          list.push({
            id: d.id,
            sessionToken: data.sessionToken || d.id,
            subject: data.subject || data.course || data.subjectName || 'Class Lecture',
            subjectType: data.subjectType || data.type || '',
            className: data.className || data.classId || '',
            classId: data.classId,
            topic: data.topic || data.title || `${data.subject || 'Classroom'} Lecture`,
            classroom: data.classroom || data.room || data.assignedRoom || 'Classroom',
            instructor: data.instructor || data.teacher || data.markedBy || 'Faculty Member',
            date: data.date || (data.createdAt ? String(data.createdAt).split('T')[0] : new Date().toISOString().split('T')[0]),
            startTime: data.startTime || '10:00 AM',
            endTime: data.endTime || '10:40 AM',
            windowStartMinutes: typeof data.windowStartMinutes === 'number' ? data.windowStartMinutes : 600,
            windowEndMinutes: typeof data.windowEndMinutes === 'number' ? data.windowEndMinutes : 640,
            isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
            createdAt: data.createdAt || data.timestamp || new Date().toISOString()
          });
        });
        // Exclude legacy alias documents if any remain
        const filteredList = list.filter(s => s.id !== 'active_session' && s.id !== 'active' && s.id !== 'current');
        setSessions(filteredList);
      }, (err) => {
        console.warn('AttendanceSessions snapshot notice:', err);
      });
    } catch (err) {
      console.warn('Sessions listener error:', err);
    }

    // Real-time listener for timetable schedule from Firestore (timetableSchedule/schedule_master)
    let unsubscribeTimetable: (() => void) | null = null;
    try {
      const timetableDocRef = doc(db, 'timetableSchedule', 'schedule_master');
      unsubscribeTimetable = onSnapshot(timetableDocRef, (snapshot) => {
        if (snapshot.exists()) {
          updateTimetableFromFirestore(snapshot.data());
        }
      }, (err) => {
        console.warn('TimetableSchedule snapshot notice:', err);
      });
    } catch (err) {
      console.warn('TimetableSchedule listener error:', err);
    }

    // Immediate Auth listener
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUserProfile(null);
        setIsAccountLocked(false);
        setIsLoading(false);
        clearTimeout(safetyTimer);
        return;
      }

      const uid = user.uid;
      const currentDeviceId = getOrCreateDeviceId();

      // Handler for loaded student profile
      const handleLoadedProfile = async (profile: UserProfile, sourceDocRef: any) => {
        clearTimeout(safetyTimer);

        // 🛑 SCENARIO A: Remote Revocation / Quick Reactivate on Primary Phone
        // If this device was explicitly revoked or force-logged out by Admin, wipe local tokens & sign out cleanly
        if (isDeviceRevoked(profile, currentDeviceId)) {
          console.warn('⚠️ Session revoked by administrator. Logging out this device...');
          await clearStudentSession();
          setUserProfile(null);
          setIsAccountLocked(false);
          setIsLoading(false);
          setRevocationNotice('Your session on this device was terminated by the administrator. Please log in from your primary registered phone.');
          return;
        }

        // 🛑 SCENARIO B: Account is locked due to an unresolved security flag
        if (profile.accountStatus === 'locked') {
          setUserProfile(profile);
          setIsAccountLocked(true);
          setLockedReason(profile.lockReason || 'Single-device binding security restriction');
          setIsLoading(false);
          return;
        }

        // Auto-assign Geology to MDC if not set
        if (!profile.mdc || !profile.mdc.trim()) {
          profile = { ...profile, mdc: 'Geology' };
          updateDoc(sourceDocRef, { mdc: 'Geology' }).catch(() => {});
        }

        const authorizedId = profile.authorizedDeviceId || profile.boundDeviceId;

        // Initial device binding if no device is registered
        if (!authorizedId) {
          const deviceInfo = getDeviceDescription();
          const nowIso = new Date().toISOString();
          const updatePayload = {
            authorizedDeviceId: currentDeviceId,
            boundDeviceId: currentDeviceId,
            authorizedDeviceModel: deviceInfo,
            deviceInfo: deviceInfo,
            accountStatus: 'active' as const,
            updatedAt: nowIso
          };

          updateDoc(sourceDocRef, updatePayload).catch(() => {});
          setUserProfile({ ...profile, ...updatePayload });
          setIsAccountLocked(false);
          setIsLoading(false);
          return;
        }

        // Check Single Device Binding match
        if (authorizedId !== currentDeviceId) {
          const deviceModel = getDeviceDescription();
          const lockReason = `Unauthorized hardware login: Attempted from ${deviceModel} (${currentDeviceId.slice(0, 16)})`;
          const nowIso = new Date().toISOString();

          updateDoc(sourceDocRef, {
            accountStatus: 'locked',
            lockReason: lockReason,
            lastMismatchDetectedAt: nowIso,
            lastMismatchDetails: {
              attemptedDeviceId: currentDeviceId,
              attemptedDeviceModel: deviceModel,
              detectedAt: nowIso
            },
            updatedAt: nowIso
          }).catch(() => {});

          setUserProfile({
            ...profile,
            accountStatus: 'locked',
            lockReason
          });
          setIsAccountLocked(true);
          setLockedReason(lockReason);
          setIsLoading(false);
          return;
        }

        // Active authorized student
        setUserProfile(profile);
        setIsAccountLocked(false);
        setIsLoading(false);
      };

      // Subscribe to students/{uid} as primary doc
      const studentDocRef = doc(db, 'students', uid);
      unsubscribeStudentDoc = onSnapshot(studentDocRef, (docSnap) => {
        if (docSnap.exists()) {
          handleLoadedProfile(docSnap.data() as UserProfile, studentDocRef);
        } else {
          // Fallback to users/{uid}
          const userDocRef = doc(db, 'users', uid);
          getDoc(userDocRef).then((uSnap) => {
            if (uSnap.exists()) {
              handleLoadedProfile(uSnap.data() as UserProfile, userDocRef);
            } else {
              setUserProfile(null);
              setIsLoading(false);
            }
          }).catch(() => {
            setIsLoading(false);
          });
        }
      }, (err) => {
        console.warn('Student profile sync notice:', err);
        setIsLoading(false);
      });

      // Subscribe to student's attendance records (both studentId == uid and studentUid == uid)
      const attRef = collection(db, 'attendance');
      const qAtt1 = query(attRef, where('studentId', '==', uid));
      const qAtt2 = query(attRef, where('studentUid', '==', uid));

      const recordsMap = new Map<string, AttendanceRecord>();

      const handleAttendanceSnapshot = (snap: any) => {
        snap.forEach((d: any) => {
          const data = d.data();
          const parsedRecord: AttendanceRecord = {
            id: d.id,
            sessionId: data.sessionId || d.id.split('_')[0] || '',
            classId: data.classId,
            studentId: data.studentId || data.studentUid || uid,
            studentUid: data.studentUid || data.studentId || uid,
            studentName: data.studentName || '',
            studentRollNumber: data.rollNumber || data.studentRollNumber || '',
            rollNumber: data.rollNumber || data.studentRollNumber || '',
            institutionalId: data.institutionalId || data.rollNumber || '',
            subject: data.subject || 'Class Lecture',
            date: data.date || (data.timestamp ? String(data.timestamp).split('T')[0] : new Date().toISOString().split('T')[0]),
            status: data.status || 'present',
            method: data.method || 'manual_admin',
            verificationMethod: data.verificationMethod || data.method || 'QR_SCAN',
            markedBy: data.markedBy,
            markedAt: data.markedAt,
            notes: data.notes,
            location: data.location,
            deviceId: data.deviceId,
            exactServerTime: data.exactServerTime,
            timestamp: data.timestamp || data.markedAt || data.updatedAt || new Date().toISOString(),
            updatedAt: data.updatedAt
          };
          recordsMap.set(d.id, parsedRecord);
        });
        setRecords(Array.from(recordsMap.values()));
      };

      const unsub1 = onSnapshot(qAtt1, handleAttendanceSnapshot, (err) => {
        console.warn('Attendance studentId sync notice:', err);
      });
      const unsub2 = onSnapshot(qAtt2, handleAttendanceSnapshot, (err) => {
        console.warn('Attendance studentUid sync notice:', err);
      });

      unsubscribeRecords = () => {
        unsub1();
        unsub2();
      };

      // Subscribe to correction requests (where studentId == uid)
      const reqRef = collection(db, 'correctionRequests');
      const qReq = query(reqRef, where('studentId', '==', uid));
      unsubscribeRequests = onSnapshot(qReq, (snap) => {
        const reqMap = new Map<string, CorrectionRequest>();
        snap.forEach(d => {
          const data = d.data() as CorrectionRequest;
          const docId = d.id || data.id || `req_${Date.now()}_${Math.random()}`;
          reqMap.set(docId, { ...data, id: docId });
        });
        const list = Array.from(reqMap.values());
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setCorrectionRequests(list);
      }, (err) => {
        console.warn('CorrectionRequests sync error:', err);
      });

      // Subscribe to notifications (where recipientId == uid)
      const notifRef = collection(db, 'notifications');
      const qNotif = query(notifRef, where('recipientId', '==', uid));
      unsubscribeNotifs = onSnapshot(qNotif, (snap) => {
        const notifMap = new Map<string, NotificationItem>();
        snap.forEach(d => {
          const data = d.data() as NotificationItem;
          const docId = d.id || data.id || `notif_${Date.now()}_${Math.random()}`;
          notifMap.set(docId, { ...data, id: docId });
        });
        const list = Array.from(notifMap.values());
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setNotifications(list);
      }, (err) => {
        console.warn('Notifications sync error:', err);
      });
    });

    return () => {
      clearTimeout(safetyTimer);
      unsubscribeAuth();
      if (unsubscribeStudentDoc) unsubscribeStudentDoc();
      if (unsubscribeUserDoc) unsubscribeUserDoc();
      if (unsubscribeRecords) unsubscribeRecords();
      if (unsubscribeRequests) unsubscribeRequests();
      if (unsubscribeNotifs) unsubscribeNotifs();
      if (unsubscribeSessions) unsubscribeSessions();
      if (unsubscribeAdmins) unsubscribeAdmins();
      if (unsubscribeTimetable) unsubscribeTimetable();
    };
  }, []);

  // Enrolled subjects of student
  const enrolled = useMemo(() => getEnrolledSubjects(userProfile), [userProfile]);

  // Unified Sessions: Combines official Firestore attendanceSessions with all session IDs in student attendance records
  const unifiedSessions = useMemo(() => {
    const sessionMap = new Map<string, AttendanceSession>();

    // 1. Add all official sessions from Firestore attendanceSessions
    sessions.forEach(s => {
      const resolvedSub = resolveSubjectNameForSession(
        { subject: s.subject, subjectType: s.subjectType, instructor: s.instructor, classId: s.classId },
        enrolled,
        teachers
      );
      const teacherDetails = findTeacherDetailsForSubject(resolvedSub, s.subjectType || '', teachers);
      sessionMap.set(s.id, {
        ...s,
        subject: resolvedSub,
        instructor: cleanInstructorName(s.instructor || teacherDetails.instructor),
        classroom: s.classroom || teacherDetails.classroom
      });
    });

    // 2. Add sessions referenced by student attendance records if not already in sessionMap
    records.forEach(rec => {
      if (rec.sessionId && !sessionMap.has(rec.sessionId)) {
        const resolvedSub = resolveSubjectNameForSession(
          { subject: rec.subject, markedBy: rec.markedBy, notes: rec.notes, classId: rec.classId },
          enrolled,
          teachers
        );
        const teacherDetails = findTeacherDetailsForSubject(resolvedSub, '', teachers);
        sessionMap.set(rec.sessionId, {
          id: rec.sessionId,
          sessionToken: rec.sessionId,
          subject: resolvedSub,
          subjectType: enrolled.find(e => e.name === resolvedSub)?.type || 'Course',
          className: rec.classId || userProfile?.section || 'Class',
          classId: rec.classId,
          topic: rec.notes || `${resolvedSub} Lecture`,
          classroom: teacherDetails.classroom || 'Classroom',
          instructor: cleanInstructorName(rec.markedBy || teacherDetails.instructor || 'Faculty'),
          date: rec.date || (rec.timestamp ? String(rec.timestamp).split('T')[0] : new Date().toISOString().split('T')[0]),
          startTime: teacherDetails.scheduleTime?.split('–')[0]?.trim() || '10:00 AM',
          endTime: teacherDetails.scheduleTime?.split('–')[1]?.trim() || '10:40 AM',
          windowStartMinutes: 600,
          windowEndMinutes: 640,
          isActive: false,
          createdAt: rec.timestamp || new Date().toISOString()
        });
      }
    });

    return Array.from(sessionMap.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [sessions, records, enrolled, teachers, userProfile]);

  // Today's Sessions & Records
  const todayStr = new Date().toISOString().split('T')[0];
  const todaySessions = unifiedSessions.filter(s => s.date === todayStr);
  const todayRecords = records.filter(r => todaySessions.some(ts => ts.id === r.sessionId));

  // Stats calculation (Overall and Per-Subject attendance)
  const stats: AttendanceStats = calculateAttendanceStats(unifiedSessions, records);
  const subjectSummaries: SubjectAttendanceSummary[] = calculateSubjectAttendanceStats(
    unifiedSessions,
    records,
    teachers,
    userProfile
  );

  // Handling registration complete
  const handleRegistrationComplete = (newProfile: UserProfile) => {
    setUserProfile(newProfile);
    setIsAccountLocked(false);
    setActiveTab('dashboard');
  };

  // Handling account locked from login
  const handleAccountLocked = (profile: UserProfile) => {
    setUserProfile(profile);
    setIsAccountLocked(true);
    setLockedReason(profile.lockReason || 'Single-device policy violation');
  };

  // Attendance marked callback
  const handleAttendanceMarked = (newRecord: AttendanceRecord) => {
    setRecords(prev => {
      const filtered = prev.filter(r => r.id !== newRecord.id);
      return [...filtered, newRecord];
    });
  };

  // Direct correction trigger from history / dashboard
  const handleRequestCorrectionForSession = (session: AttendanceSession) => {
    setPreFillCorrectionSession(session);
    setActiveTab('requests');
  };

  const handleTrackSubjectInHistory = (subjectName: string) => {
    setHistorySubjectFilter(subjectName);
    setActiveTab('history');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 p-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4 animate-bounce">
          <QrCode className="w-6 h-6" />
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
          <span>Verifying Student Credentials & Device Binding...</span>
        </div>
      </div>
    );
  }

  // 1. Account Locked View (Strict Hardware Device Security)
  if (isAccountLocked && userProfile) {
    return (
      <LockedAccountScreen 
        userProfile={userProfile} 
        currentDeviceId={getOrCreateDeviceId()} 
        onLogout={handleLoggedOut}
      />
    );
  }

  // 2. Unregistered / Logged Out View (4-Step QR Registration or Return Sign In)
  if (!userProfile) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between">
        {/* Simple Top Bar with Return Sign In Link */}
        <header className="border-b border-slate-800/80 bg-slate-900/60 px-4 sm:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <QrCode className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm tracking-tight text-white">Attend My Class</span>
          </div>

          <button
            id="open-return-login-btn"
            onClick={() => setIsLoginModalOpen(true)}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
            <span>Already Registered? Sign In</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center">
          <RegistrationFlow 
            onRegistrationComplete={handleRegistrationComplete}
            onOpenLogin={() => setIsLoginModalOpen(true)}
            isOnline={isOnline}
          />
        </main>

        <footer className="py-4 border-t border-slate-800/60 text-center text-xs text-slate-400">
          Attend My Class • Student Attendance Portal
        </footer>

        <StudentLoginModal
          isOpen={isLoginModalOpen}
          onClose={() => setIsLoginModalOpen(false)}
          onLoginSuccess={(profile) => {
            setUserProfile(profile);
            setActiveTab('dashboard');
          }}
          onAccountLocked={handleAccountLocked}
        />

        <RevokedDeviceLogoutModal
          isOpen={isHookRevoked || !!revocationNotice}
          message={hookRevokeMessage || revocationNotice || undefined}
          onLoggedOut={handleLoggedOut}
        />
      </div>
    );
  }

  // 3. Registered Student Main Application Dashboard & Navigation
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col relative selection:bg-emerald-500/30 selection:text-emerald-200">
      {/* Sticky App Header */}
      <Navbar
        userProfile={userProfile}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        notifications={notifications}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenQRScanner={() => setIsQRScannerOpen(true)}
        onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        onOpenHolidaysModal={() => setIsHolidaysModalOpen(true)}
        todayHoliday={todayHoliday}
        isOnline={isOnline}
      />

      {/* Togglable Mobile Sidebar Drawer (iPhone Sheet style) */}
      <MobileSidebarDrawer
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        userProfile={userProfile}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        notifications={notifications}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenQRScanner={() => setIsQRScannerOpen(true)}
        onOpenHolidaysModal={() => setIsHolidaysModalOpen(true)}
        todayHoliday={todayHoliday}
        holidaysCount={holidays.length}
        isOnline={isOnline}
        todaySessions={todaySessions}
      />

      {/* Main Content Area with safe clearance for iPhone bottom bar */}
      <main className="flex-1 pb-28 md:pb-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            userProfile={userProfile}
            todaySessions={todaySessions}
            todayRecords={todayRecords}
            stats={stats}
            teachers={teachers}
            subjectSummaries={subjectSummaries}
            todayHoliday={todayHoliday}
            holidays={holidays}
            onOpenHolidaysModal={() => setIsHolidaysModalOpen(true)}
            onOpenQRScanner={() => setIsQRScannerOpen(true)}
            onNavigateTab={setActiveTab}
            onRequestCorrection={handleRequestCorrectionForSession}
            onTrackSubjectInHistory={handleTrackSubjectInHistory}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            sessions={unifiedSessions}
            records={records}
            subjectSummaries={subjectSummaries}
            selectedSubjectFilter={historySubjectFilter}
            onSelectSubjectFilter={setHistorySubjectFilter}
            onRequestCorrection={handleRequestCorrectionForSession}
            holidays={holidays}
            onOpenHolidaysModal={() => setIsHolidaysModalOpen(true)}
          />
        )}

        {activeTab === 'requests' && (
          <CorrectionRequestsView
            userProfile={userProfile}
            requests={correctionRequests}
            sessions={unifiedSessions}
            onNewRequestCreated={(req) => setCorrectionRequests(prev => {
              if (prev.some(r => r.id === req.id || (r.attendanceDate === req.attendanceDate && r.subject === req.subject && r.createdAt === req.createdAt))) {
                return prev;
              }
              return [req, ...prev];
            })}
            selectedPreFillSession={preFillCorrectionSession}
            onClearPreFill={() => setPreFillCorrectionSession(null)}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            userProfile={userProfile}
            onProfileUpdated={(updated) => setUserProfile(updated)}
          />
        )}
      </main>

      {/* iPhone Style Fixed Bottom Navigation Bar (Mobile Only) */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenQRScanner={() => setIsQRScannerOpen(true)}
        onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        isSidebarOpen={isSidebarOpen}
        notifications={notifications}
      />

      {/* Academic Holidays Schedule Modal */}
      <AcademicHolidaysModal
        isOpen={isHolidaysModalOpen}
        onClose={() => setIsHolidaysModalOpen(false)}
        holidays={holidays}
        todayHoliday={todayHoliday}
        userProfile={userProfile}
        records={records}
      />

      {/* Daily Attendance QR Scanner Modal */}
      <QRScannerModal
        isOpen={isQRScannerOpen}
        onClose={() => setIsQRScannerOpen(false)}
        userProfile={userProfile}
        onAttendanceMarked={handleAttendanceMarked}
      />

      {/* Notifications Modal */}
      <NotificationsModal
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        onMarkAllAsRead={() => {
          setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
        }}
      />

      {/* Revocation Security Modal */}
      <RevokedDeviceLogoutModal
        isOpen={isHookRevoked || !!revocationNotice}
        message={hookRevokeMessage || revocationNotice || undefined}
        onLoggedOut={handleLoggedOut}
      />
    </div>
  );
}
