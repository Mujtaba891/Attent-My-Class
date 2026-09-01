import { AttendanceRecord, AttendanceSession, AttendanceStats, CorrectionRequest, SubjectAttendanceSummary, TeacherProfile, UserProfile } from '../types';

export function calculateAttendanceStats(
  sessions: AttendanceSession[],
  records: AttendanceRecord[]
): AttendanceStats {
  const recordMap = new Map<string, AttendanceRecord>();
  records.forEach(r => recordMap.set(r.sessionId, r));

  const totalClasses = sessions.length;
  let presentCount = 0;
  let absentCount = 0;
  let excusedCount = 0;

  // Weekly & Monthly calculations
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  
  // Calculate start of current week (Monday)
  const startOfWeek = new Date(now);
  const day = startOfWeek.getDay();
  const diffToMonday = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
  startOfWeek.setDate(diffToMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  let weeklyTotal = 0;
  let weeklyPresent = 0;
  let weeklyAbsent = 0;

  let monthlyTotal = 0;
  let monthlyPresent = 0;
  let monthlyAbsent = 0;

  sessions.forEach(session => {
    const record = recordMap.get(session.id);
    const sessionDate = new Date(session.date + 'T12:00:00');
    const isThisWeek = sessionDate >= startOfWeek;
    const isThisMonth = session.date.startsWith(currentMonthKey);

    const statusLower = record?.status?.toLowerCase();
    const isPresent = statusLower === 'present';
    const isExcused = statusLower === 'excused';

    if (isPresent) {
      presentCount++;
    } else if (isExcused) {
      excusedCount++;
      presentCount++; // Excused counts positively or neutrally
    } else {
      absentCount++;
    }

    if (isThisWeek) {
      weeklyTotal++;
      if (isPresent || isExcused) weeklyPresent++;
      else weeklyAbsent++;
    }

    if (isThisMonth) {
      monthlyTotal++;
      if (isPresent || isExcused) monthlyPresent++;
      else monthlyAbsent++;
    }
  });

  const percentage = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;
  const weeklyPercentage = weeklyTotal > 0 ? Math.round((weeklyPresent / weeklyTotal) * 100) : 0;
  const monthlyPercentage = monthlyTotal > 0 ? Math.round((monthlyPresent / monthlyTotal) * 100) : 0;

  return {
    totalClasses,
    presentCount,
    absentCount,
    excusedCount,
    percentage,
    weeklyTotal,
    weeklyPresent,
    weeklyAbsent,
    weeklyPercentage,
    monthlyTotal,
    monthlyPresent,
    monthlyAbsent,
    monthlyPercentage
  };
}

/**
 * Helper to extract student's enrolled subjects strictly from userProfile
 */
export function getEnrolledSubjects(userProfile?: UserProfile | null): { name: string; type: string }[] {
  if (!userProfile) return [];

  const list: { name: string; type: string }[] = [];

  if (userProfile.major && userProfile.major.trim()) {
    list.push({ name: userProfile.major.trim(), type: 'Major' });
  }
  if (userProfile.minor && userProfile.minor.trim()) {
    list.push({ name: userProfile.minor.trim(), type: 'Minor' });
  }
  if (userProfile.mdc && userProfile.mdc.trim()) {
    list.push({ name: userProfile.mdc.trim(), type: 'MDC' });
  }
  if (userProfile.skills && userProfile.skills.trim()) {
    list.push({ name: userProfile.skills.trim(), type: 'SEC' });
  }
  if (userProfile.aec && userProfile.aec.trim()) {
    list.push({ name: userProfile.aec.trim(), type: 'AEC' });
  }
  if (userProfile.vac1 && userProfile.vac1.trim()) {
    list.push({ name: userProfile.vac1.trim(), type: 'VAC I' });
  }
  if (userProfile.vac2 && userProfile.vac2.trim()) {
    list.push({ name: userProfile.vac2.trim(), type: 'VAC II' });
  }

  return list;
}

/**
 * Strips designations (e.g. Assistant Professor / Faculty, Professor, Dr., etc.)
 * returning simple clean name (e.g. "Afshana")
 */
export function cleanInstructorName(rawName?: string): string {
  if (!rawName) return 'Faculty';
  let cleaned = rawName.trim();
  // Remove "Instructor:" prefix if present
  cleaned = cleaned.replace(/^Instructor\s*:\s*/i, '');
  // Remove designations / titles like "Assistant Professor / Faculty", "Assistant Professor", etc.
  cleaned = cleaned.replace(/^(Assistant\s+Professor\s*\/?\s*Faculty|Assistant\s+Professor|Associate\s+Professor|Professor|Faculty\s+Member|Faculty|Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)[\s\:\-]+/i, '');
  cleaned = cleaned.replace(/^Assistant\s+Professor\s*\/?\s*Faculty\s*/i, '');
  cleaned = cleaned.replace(/Assistant\s+Professor\s*\/?\s*Faculty/gi, '').trim();
  
  if (!cleaned || cleaned.toLowerCase() === 'faculty' || cleaned.toLowerCase() === 'faculty member') {
    return 'Faculty';
  }
  return cleaned;
}

/**
 * Helper to derive standard schedule timing based on subject type and course name
 */
export function getStandardScheduleForCourse(subjectName: string, subjectType: string): { timing: string; defaultRoom?: string } {
  const norm = (subjectName || '').toLowerCase().trim();
  const type = (subjectType || '').toLowerCase().trim();

  if (type === 'minor' || norm.includes('minor') || norm.includes('applied it')) {
    return { timing: '10:40 AM – 11:20 AM (Period II)', defaultRoom: 'IT Department Room 1' };
  }
  if (type === 'major' || norm.includes('major') || norm.includes('information technology')) {
    return { timing: '11:20 AM – 12:00 PM (Period III)', defaultRoom: 'IT Department Hall' };
  }
  if (type === 'mdc' || norm.includes('mdc') || norm.includes('geology') || norm.includes('multidisciplinary')) {
    return { timing: '10:00 AM – 10:40 AM (Mon–Wed)', defaultRoom: 'Geology Dept / Room 1' };
  }
  if (type === 'skill' || type === 'sec' || norm.includes('skill') || norm.includes('sec') || norm.includes('html') || norm.includes('web design')) {
    return { timing: '10:00 AM – 10:40 AM (Thu–Sat)', defaultRoom: 'Computer Lab 1' };
  }
  if (type === 'vac' || norm.includes('vac') || norm.includes('environmental') || norm.includes('understanding india') || norm.includes('health') || norm.includes('digital')) {
    return { timing: '2:00 PM – 2:40 PM (Period VIII)', defaultRoom: 'Allocated Room' };
  }
  if (type === 'aec' || norm.includes('aec') || norm.includes('english') || norm.includes('communicative')) {
    return { timing: '2:40 PM – 3:20 PM (Period IX)', defaultRoom: 'English Dept Room 4' };
  }
  if (type === 'practical' || type === 'lab' || norm.includes('lab') || norm.includes('practical')) {
    return { timing: '12:00 PM – 02:00 PM (Lab Slot)', defaultRoom: 'Practical Laboratory' };
  }

  return { timing: '10:00 AM – 10:40 AM', defaultRoom: 'Main Classroom' };
}

/**
 * Finds teacher details and room/timing for a specific subject
 */
export function findTeacherDetailsForSubject(
  subjectName: string,
  subjectType: string,
  teachers: TeacherProfile[] = []
): {
  instructor: string;
  classroom: string;
  scheduleTime?: string;
  department?: string;
} {
  const normSub = subjectName.trim().toLowerCase();
  const standardSchedule = getStandardScheduleForCourse(subjectName, subjectType);

  for (const teacher of teachers) {
    const teacherName = cleanInstructorName(teacher.name || 'Faculty');
    const teacherRoom = teacher.assignedRoom || teacher.officeLocation || standardSchedule.defaultRoom || 'Classroom';
    const teacherDept = teacher.department;

    // 1. Check teacher's assignments array
    if (teacher.assignments && Array.isArray(teacher.assignments)) {
      // Find assignment matching subject and subjectType
      const exactAssign = teacher.assignments.find(
        a => a.subject && a.subject.trim().toLowerCase() === normSub &&
             (!subjectType || !a.subjectType || a.subjectType.toLowerCase() === subjectType.toLowerCase())
      );
      if (exactAssign) {
        return {
          instructor: teacherName,
          classroom: exactAssign.room || teacherRoom,
          scheduleTime: exactAssign.startTime && exactAssign.endTime ? `${exactAssign.startTime} – ${exactAssign.endTime}` : standardSchedule.timing,
          department: teacherDept
        };
      }

      // Any assignment matching subject
      const anyAssign = teacher.assignments.find(
        a => a.subject && a.subject.trim().toLowerCase() === normSub
      );
      if (anyAssign) {
        return {
          instructor: teacherName,
          classroom: anyAssign.room || teacherRoom,
          scheduleTime: anyAssign.startTime && anyAssign.endTime ? `${anyAssign.startTime} – ${anyAssign.endTime}` : standardSchedule.timing,
          department: teacherDept
        };
      }
    }

    // 2. Check direct teacher fields
    if (teacher.assignedSubject && teacher.assignedSubject.trim().toLowerCase() === normSub) {
      return {
        instructor: teacherName,
        classroom: teacherRoom,
        scheduleTime: standardSchedule.timing,
        department: teacherDept
      };
    }

    // 3. Check department match (e.g. Department of Geology -> Geology)
    if (teacherDept && teacherDept.toLowerCase().includes(normSub)) {
      return {
        instructor: teacherName,
        classroom: teacherRoom,
        scheduleTime: standardSchedule.timing,
        department: teacherDept
      };
    }
  }

  return {
    instructor: 'Faculty',
    classroom: standardSchedule.defaultRoom || 'Classroom',
    scheduleTime: standardSchedule.timing,
    department: undefined
  };
}

/**
 * Resolves which enrolled subject a session or attendance record belongs to
 */
export function resolveSubjectNameForSession(
  sessionOrRecord: {
    subject?: string;
    subjectType?: string;
    instructor?: string;
    markedBy?: string;
    notes?: string;
    classId?: string;
  },
  enrolledSubjects: { name: string; type: string }[],
  teachers: TeacherProfile[] = []
): string {
  if (enrolledSubjects.length === 0) {
    return sessionOrRecord.subject || 'General Lecture';
  }

  const rawSub = (sessionOrRecord.subject || '').trim().toLowerCase();
  const rawTeacher = (sessionOrRecord.markedBy || sessionOrRecord.instructor || '').trim().toLowerCase();
  const rawType = (sessionOrRecord.subjectType || '').trim().toLowerCase();

  // 1. Direct name match with an enrolled subject
  for (const enrolled of enrolledSubjects) {
    const eName = enrolled.name.trim().toLowerCase();
    if (rawSub === eName || (rawSub.length > 2 && rawSub.includes(eName)) || (eName.length > 2 && eName.includes(rawSub))) {
      return enrolled.name;
    }
  }

  // 2. Teacher name match -> map to what that teacher teaches among enrolled subjects
  if (rawTeacher) {
    for (const teacher of teachers) {
      const tName = (teacher.name || '').toLowerCase();
      const tFull = (`${teacher.designation || ''} ${teacher.name || ''}`).toLowerCase();
      if (tName && (rawTeacher.includes(tName) || tName.includes(rawTeacher) || tFull.includes(rawTeacher))) {
        // Find which subject this teacher teaches
        const teacherSubjects: string[] = [];
        if (teacher.assignedSubject) teacherSubjects.push(teacher.assignedSubject.toLowerCase());
        if (teacher.assignments && Array.isArray(teacher.assignments)) {
          teacher.assignments.forEach(a => { if (a.subject) teacherSubjects.push(a.subject.toLowerCase()); });
        }
        if (teacher.department) {
          teacherSubjects.push(teacher.department.toLowerCase());
        }

        // Match against student's enrolled subjects
        for (const enrolled of enrolledSubjects) {
          const eName = enrolled.name.toLowerCase();
          if (teacherSubjects.some(ts => ts.includes(eName) || eName.includes(ts))) {
            return enrolled.name;
          }
        }
      }
    }
  }

  // 3. Subject Type Match (e.g. MDC, SEC, Major, Minor)
  if (rawType || rawSub.includes('mdc') || rawSub.includes('multidisciplinary') || rawSub.includes('sec') || rawSub.includes('skill')) {
    if (rawType === 'mdc' || rawSub.includes('mdc') || rawSub.includes('multidisciplinary')) {
      const mdcSub = enrolledSubjects.find(e => e.type.toUpperCase() === 'MDC');
      if (mdcSub) return mdcSub.name;
    }
    if (rawType === 'sec' || rawSub.includes('sec') || rawSub.includes('skill')) {
      const secSub = enrolledSubjects.find(e => e.type.toUpperCase() === 'SEC');
      if (secSub) return secSub.name;
    }
    if (rawType === 'major' || rawSub.includes('major')) {
      const majorSub = enrolledSubjects.find(e => e.type.toUpperCase() === 'MAJOR');
      if (majorSub) return majorSub.name;
    }
    if (rawType === 'minor' || rawSub.includes('minor')) {
      const minorSub = enrolledSubjects.find(e => e.type.toUpperCase() === 'MINOR');
      if (minorSub) return minorSub.name;
    }
  }

  // 4. If session is generic (e.g. "Class Lecture", "core_class"), default to Major or first enrolled subject
  return enrolledSubjects[0].name;
}

/**
 * Calculates per-subject attendance statistics strictly for the student's enrolled subjects.
 * Never creates duplicate subjects or phantom cards.
 */
export function calculateSubjectAttendanceStats(
  sessions: AttendanceSession[],
  records: AttendanceRecord[],
  teachers: TeacherProfile[] = [],
  userProfile?: UserProfile | null
): SubjectAttendanceSummary[] {
  const recordMap = new Map<string, AttendanceRecord>();
  records.forEach(r => recordMap.set(r.sessionId, r));

  // 1. Get student's enrolled subjects
  let enrolled = getEnrolledSubjects(userProfile);

  // If user has no profile or no subjects enrolled, derive from sessions
  if (enrolled.length === 0) {
    const sessionSubjectSet = new Set<string>();
    sessions.forEach(s => {
      if (s.subject && s.subject.trim()) sessionSubjectSet.add(s.subject.trim());
    });
    if (sessionSubjectSet.size === 0) sessionSubjectSet.add('Class Lecture');
    enrolled = Array.from(sessionSubjectSet).map(sub => ({ name: sub, type: 'Course' }));
  }

  // 2. Build summary map keyed by enrolled subject name
  const summaryMap = new Map<string, {
    subject: string;
    subjectType: string;
    instructor: string;
    classroom: string;
    scheduleTime?: string;
    department?: string;
    totalClasses: number;
    presentCount: number;
    absentCount: number;
  }>();

  enrolled.forEach(sub => {
    const details = findTeacherDetailsForSubject(sub.name, sub.type, teachers);
    summaryMap.set(sub.name, {
      subject: sub.name,
      subjectType: sub.type,
      instructor: details.instructor,
      classroom: details.classroom,
      scheduleTime: details.scheduleTime,
      department: details.department || (userProfile?.department && sub.type === 'Major' ? userProfile.department : undefined),
      totalClasses: 0,
      presentCount: 0,
      absentCount: 0
    });
  });

  // 3. Map each session to exactly one of the student's enrolled subjects
  sessions.forEach(session => {
    const matchedSubjectName = resolveSubjectNameForSession(
      {
        subject: session.subject,
        subjectType: session.subjectType,
        instructor: session.instructor,
        classId: session.classId
      },
      enrolled,
      teachers
    );

    const entry = summaryMap.get(matchedSubjectName);
    if (entry) {
      entry.totalClasses++;
      const rec = recordMap.get(session.id);
      const isPresent = rec?.status?.toLowerCase() === 'present' || rec?.status?.toLowerCase() === 'excused';
      if (isPresent) {
        entry.presentCount++;
      } else {
        entry.absentCount++;
      }
    }
  });

  // 4. Calculate final percentages
  const result: SubjectAttendanceSummary[] = [];
  summaryMap.forEach(item => {
    const percentage = item.totalClasses > 0 ? Math.round((item.presentCount / item.totalClasses) * 100) : 100;
    let status: 'good' | 'warning' | 'critical' = 'good';
    if (item.totalClasses > 0) {
      if (percentage >= 75) status = 'good';
      else if (percentage >= 60) status = 'warning';
      else status = 'critical';
    }

    result.push({
      subject: item.subject,
      subjectType: item.subjectType,
      instructor: item.instructor,
      classroom: item.classroom,
      scheduleTime: item.scheduleTime || 'Schedule TBA',
      department: item.department,
      totalClasses: item.totalClasses,
      presentCount: item.presentCount,
      absentCount: item.absentCount,
      percentage,
      status
    });
  });

  return result;
}

export function getCorrectionQuotaInfo(
  requests: CorrectionRequest[],
  targetSubject?: string,
  targetMonthKey?: string
) {
  const currentMonthKey = targetMonthKey || `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
  
  // Filter by month
  const monthlyRequests = requests.filter(r => r.monthKey === currentMonthKey);
  
  // Filter by subject if specified
  const subjectRequests = targetSubject 
    ? monthlyRequests.filter(r => (r.subject || '').trim().toLowerCase() === targetSubject.trim().toLowerCase())
    : monthlyRequests;

  const used = subjectRequests.length;
  const limit = 2; // 2 requests per subject per calendar month
  const remaining = Math.max(0, limit - used);
  const isLimitReached = used >= limit;

  // Breakdown by subject for monthly overview
  const subjectBreakdown: Record<string, number> = {};
  monthlyRequests.forEach(r => {
    const sub = (r.subject || 'General').trim();
    subjectBreakdown[sub] = (subjectBreakdown[sub] || 0) + 1;
  });

  return {
    currentMonthKey,
    subject: targetSubject || undefined,
    used,
    limit,
    remaining,
    isLimitReached,
    subjectBreakdown
  };
}

/**
 * Checks if current server/device time is within session attendance window (10:00 AM - 10:40 AM)
 */
export function checkAttendanceWindowStatus(session: AttendanceSession): {
  status: 'BEFORE' | 'OPEN' | 'CLOSED';
  message: string;
} {
  // Developer override: allow testing outside the window in development environment
  // @ts-ignore
  if (import.meta.env && import.meta.env.DEV) {
    return {
      status: 'OPEN',
      message: `[DEV OVERRIDE] Attendance window is OPEN (${session.startTime} – ${session.endTime}).`
    };
  }

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // If session is explicitly marked inactive
  if (!session.isActive) {
    return {
      status: 'CLOSED',
      message: 'Attendance window has closed for this session.'
    };
  }

  // Attendance window: 10:00 AM (600 mins) to 10:40 AM (640 mins)
  if (currentMinutes < session.windowStartMinutes) {
    return {
      status: 'BEFORE',
      message: `Attendance is not active yet. Opens at ${session.startTime}.`
    };
  } else if (currentMinutes <= session.windowEndMinutes) {
    return {
      status: 'OPEN',
      message: `Attendance window is OPEN (${session.startTime} – ${session.endTime}).`
    };
  } else {
    return {
      status: 'CLOSED',
      message: `Attendance window closed at ${session.endTime}.`
    };
  }
}
