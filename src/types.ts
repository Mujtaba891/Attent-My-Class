export type AttendanceStatus = 'present' | 'absent' | 'excused' | 'Present' | 'Absent' | 'Excused';
export type RequestStatus = 'pending' | 'approved' | 'rejected' | 'Pending' | 'Approved' | 'Rejected';
export type AccountStatus = 'active' | 'locked';

export interface UserProfile {
  id: string; // Firebase Auth UID
  studentId: string; // Institutional / Student ID
  institutionalId?: string; // Roll / Registration Number
  fullName: string;
  username: string; // e.g. mujtabaalam010
  email: string;
  phone?: string;
  rollNumber?: string;
  course?: string; // e.g. B.Sc. / B.A. / B.Com. / FYUP
  department?: string; // e.g. Science / Arts / Commerce
  semester: string; // e.g. Semester 1, 2, 3...
  section?: string; // e.g. Section A, Section B
  
  // NEP / CBCS Curriculum Courses
  major?: string; // Major Subject
  minor?: string; // Minor Subject
  mdc?: string; // Multidisciplinary Course (MDC)
  skills?: string; // Skill Enhancement Course (SEC) / Skills
  vac1?: string; // Value Addition Course I (VAC I)
  vac2?: string; // Value Addition Course II (VAC II)
  aec?: string; // Ability Enhancement Course (AEC)

  avatarUrl?: string;
  photoUrl?: string;
  boundDeviceId?: string;
  authorizedDeviceId?: string;
  authorizedDeviceModel?: string;
  revokedDeviceId?: string;
  forceLogoutDeviceId?: string;
  logoutPromptMessage?: string;
  revokedDeviceIds?: string[];
  lastMismatchDetectedAt?: string;
  lastMismatchDetails?: {
    attemptedDeviceId: string;
    attemptedDeviceModel?: string;
    detectedAt: string;
  };
  deviceInfo?: string | {
    browser?: string;
    os?: string;
    screen?: string;
  };
  accountStatus: AccountStatus;
  lockReason?: string;
  lastActivity?: string;
  registeredAt: string;
  updatedAt?: string;
}

export interface AttendanceSession {
  id: string;
  sessionToken: string;
  subject: string;
  subjectType?: string;
  className?: string;
  classId?: string;
  topic: string;
  classroom: string;
  instructor: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  windowStartMinutes: number;
  windowEndMinutes: number;
  isActive: boolean;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string; // sessionId_studentUid
  sessionId: string;
  classId?: string;
  studentId: string; // UID of student
  studentUid?: string; // alias for backwards compatibility
  studentName: string;
  studentRollNumber?: string;
  rollNumber?: string;
  institutionalId?: string;
  subject: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  method: 'qr_scan' | 'correction' | 'manual' | 'manual_admin' | 'auto_absent' | string;
  verificationMethod?: string;
  scannedToken?: string;
  markedBy?: string;
  markedAt?: string;
  notes?: string;
  location?: {
    accuracy?: number;
    lat?: number;
    lng?: number;
  };
  deviceId?: string;
  timestamp: string;
  exactServerTime?: any; // FieldValue serverTimestamp or string
  updatedAt?: string;
}

export interface CorrectionRequest {
  id: string;
  studentId: string; // UID of student
  studentUid?: string; // alias for backwards compatibility
  studentName: string;
  rollNumber?: string;
  email?: string;
  sessionId?: string;
  attendanceDate: string; // YYYY-MM-DD
  subject?: string;
  subjectType?: string;
  classId?: string;
  currentStatus?: AttendanceStatus;
  requestedStatus?: AttendanceStatus;
  status: RequestStatus; // 'pending' | 'approved' | 'rejected'
  requestStatus?: RequestStatus;
  reason?: string;
  reasonCategory?: 'Medical' | 'Official College Duty' | 'Device / Network Glitch' | 'Academic / Practical Excursion' | 'Other' | string;
  reasonDetails?: string;
  monthKey: string; // e.g. 2026-09
  monthlyRequestIndex?: number;
  adminComment?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string; // Student UID
  studentUid?: string; // alias
  recipientType?: 'student' | 'admin';
  title: string;
  message: string;
  type: 'attendance' | 'correction' | 'security' | 'announcement' | 'ATTENDANCE' | 'CORRECTION' | 'SECURITY' | 'ANNOUNCEMENT' | string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorRole: 'student' | 'admin';
  action: string;
  target?: string;
  details?: string;
  timestamp: string;
}

export interface TeacherAssignment {
  id: string;
  className: string;
  room: string;
  subject: string;
  subjectType: string;
  startTime?: string;
  endTime?: string;
  duration?: number;
}

export interface TeacherProfile {
  uid: string;
  name: string;
  email?: string;
  phone?: string;
  department?: string;
  designation?: string;
  officeLocation?: string;
  assignedClass?: string;
  assignedRoom?: string;
  assignedSubject?: string;
  assignedSubjectType?: string;
  assignments?: TeacherAssignment[];
  role?: string;
  avatarUrl?: string;
  bio?: string;
}

export interface SubjectAttendanceSummary {
  subject: string;
  subjectType?: string;
  instructor?: string;
  classroom?: string;
  scheduleTime?: string;
  department?: string;
  totalClasses: number;
  presentCount: number;
  absentCount: number;
  percentage: number;
  status: 'good' | 'warning' | 'critical'; // >=75% is good, 60-74% is warning, <60% is critical
}

export interface AttendanceStats {
  totalClasses: number;
  presentCount: number;
  absentCount: number;
  excusedCount: number;
  percentage: number;
  weeklyTotal: number;
  weeklyPresent: number;
  weeklyAbsent: number;
  weeklyPercentage: number;
  monthlyTotal: number;
  monthlyPresent: number;
  monthlyAbsent: number;
  monthlyPercentage: number;
}

export interface CollegeHoliday {
  id: string; // date string YYYY-MM-DD
  date: string; // YYYY-MM-DD
  name: string;
  description?: string;
  category?: 'gazetted' | 'restricted' | 'festival' | 'national' | 'institutional' | string;
  typeLabel?: string; // e.g. "Gazetted Holiday", "National Holiday", "Festival"
  isCollegeClosed: boolean;
  symbol?: string; // e.g. "☬", "🇮🇳", "🦚", "🪔", "🎄", "🌙"
  academicYear?: string; // "2025-2026"
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: string;
}


