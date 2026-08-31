import { UserProfile } from '../types';

export interface TimetableSlot {
  slotNumber: number;
  periodLabel: string;
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  slotType: 'MDC' | 'Skill' | 'Minor' | 'Major' | 'Practical' | 'VAC' | 'AEC';
  title: string;
  description: string;
  dayPattern: 'Mon-Wed' | 'Thu-Sat' | 'Mon-Sat';
}

export interface VacCourseOption {
  code: string;
  name: string;
  fullName: string;
  days: 'Monday-Wednesday' | 'Thursday-Saturday';
  group: 'Group 1 (Sec A-F)' | 'Group 2 (Sec G-M)';
  timing: string;
}

export interface AecCourseOption {
  code: string;
  name: string;
  fullName: string;
  timing: string;
}

export interface SectionAllotment {
  section: string;
  group: 'Group 1' | 'Group 2';
  vacMonWed: {
    code: string;
    name: string;
    room: string;
    timing: string;
    period: string;
  };
  vacThuSat: {
    code: string;
    name: string;
    room: string;
    timing: string;
    period: string;
  };
  aecEnglish: {
    code: string;
    name: string;
    room: string;
    days: 'Monday-Wednesday' | 'Thursday-Saturday';
    timing: string;
  };
}

/**
 * 4 Official VAC Courses for 1st Semester
 */
export const VAC_COURSES: VacCourseOption[] = [
  {
    code: 'ESE122V',
    name: 'Environmental Science',
    fullName: 'Environmental Science (ESE122V)',
    days: 'Monday-Wednesday',
    group: 'Group 1 (Sec A-F)',
    timing: '2:00 PM – 2:40 PM'
  },
  {
    code: 'HWO122V',
    name: 'Health And Wellness',
    fullName: 'Health And Wellness (HWO122V)',
    days: 'Thursday-Saturday',
    group: 'Group 1 (Sec A-F)',
    timing: '2:00 PM – 2:40 PM'
  },
  {
    code: 'UIN122V',
    name: 'Understanding India',
    fullName: 'Understanding India (UIN122V)',
    days: 'Monday-Wednesday',
    group: 'Group 2 (Sec G-M)',
    timing: '2:00 PM – 2:40 PM'
  },
  {
    code: 'DTSO122V',
    name: 'Digital Technological Solutions',
    fullName: 'Digital Technological Solutions (DTSO122V)',
    days: 'Thursday-Saturday',
    group: 'Group 2 (Sec G-M)',
    timing: '2:00 PM – 2:40 PM'
  }
];

/**
 * Official AEC Course
 */
export const AEC_COURSES: AecCourseOption[] = [
  {
    code: 'ENL122A',
    name: 'English Communication Skills',
    fullName: 'English Communication Skills (ENL122A)',
    timing: '2:40 PM – 3:20 PM'
  }
];

/**
 * Complete Section-wise Room Allotment Data for VAC and AEC from Official Notice (Sections A to M)
 */
export const SECTION_ALLOTMENTS: Record<string, SectionAllotment> = {
  'Section A': {
    section: 'Section A',
    group: 'Group 1',
    vacMonWed: { code: 'ESE122V', name: 'Environmental Science', room: 'R-2', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'HWO122V', name: 'Health And Wellness', room: 'R-2', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-2', days: 'Monday-Wednesday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section B': {
    section: 'Section B',
    group: 'Group 1',
    vacMonWed: { code: 'ESE122V', name: 'Environmental Science', room: 'R-5', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'HWO122V', name: 'Health And Wellness', room: 'R-5', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-3', days: 'Monday-Wednesday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section C': {
    section: 'Section C',
    group: 'Group 1',
    vacMonWed: { code: 'ESE122V', name: 'Environmental Science', room: 'R-37', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'HWO122V', name: 'Health And Wellness', room: 'R-37', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-4', days: 'Monday-Wednesday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section D': {
    section: 'Section D',
    group: 'Group 1',
    vacMonWed: { code: 'ESE122V', name: 'Environmental Science', room: 'R-6', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'HWO122V', name: 'Health And Wellness', room: 'R-6', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-5', days: 'Monday-Wednesday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section E': {
    section: 'Section E',
    group: 'Group 1',
    vacMonWed: { code: 'ESE122V', name: 'Environmental Science', room: 'R-10', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'HWO122V', name: 'Health And Wellness', room: 'R-10', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-7', days: 'Monday-Wednesday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section F': {
    section: 'Section F',
    group: 'Group 1',
    vacMonWed: { code: 'ESE122V', name: 'Environmental Science', room: 'R-13', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'HWO122V', name: 'Health And Wellness', room: 'R-13', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-8', days: 'Monday-Wednesday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section G': {
    section: 'Section G',
    group: 'Group 2',
    vacMonWed: { code: 'UIN122V', name: 'Understanding India', room: 'R-01', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'DTSO122V', name: 'Digital Technological Solutions', room: 'R-01', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-2', days: 'Thursday-Saturday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section H': {
    section: 'Section H',
    group: 'Group 2',
    vacMonWed: { code: 'UIN122V', name: 'Understanding India', room: 'R-27', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'DTSO122V', name: 'Digital Technological Solutions', room: 'R-27', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-3', days: 'Thursday-Saturday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section I': {
    section: 'Section I',
    group: 'Group 2',
    vacMonWed: { code: 'UIN122V', name: 'Understanding India', room: 'R-39', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'DTSO122V', name: 'Digital Technological Solutions', room: 'R-39', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-4', days: 'Thursday-Saturday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section J': {
    section: 'Section J',
    group: 'Group 2',
    vacMonWed: { code: 'UIN122V', name: 'Understanding India', room: 'R-40', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'DTSO122V', name: 'Digital Technological Solutions', room: 'R-40', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-5', days: 'Thursday-Saturday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section K': {
    section: 'Section K',
    group: 'Group 2',
    vacMonWed: { code: 'UIN122V', name: 'Understanding India', room: 'R-11', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'DTSO122V', name: 'Digital Technological Solutions', room: 'R-11', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-7', days: 'Thursday-Saturday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section L': {
    section: 'Section L',
    group: 'Group 2',
    vacMonWed: { code: 'UIN122V', name: 'Understanding India', room: 'R-CA deptt', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'DTSO122V', name: 'Digital Technological Solutions', room: 'R-CA deptt', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-8', days: 'Thursday-Saturday', timing: '2:40 PM – 3:20 PM' }
  },
  'Section M': {
    section: 'Section M',
    group: 'Group 2',
    vacMonWed: { code: 'UIN122V', name: 'Understanding India', room: 'R-CA deptt', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    vacThuSat: { code: 'DTSO122V', name: 'Digital Technological Solutions', room: 'R-CA deptt', timing: '2:00 PM – 2:40 PM', period: 'Period VIII' },
    aecEnglish: { code: 'ENL122A', name: 'English Communication Skills', room: 'R-9', days: 'Thursday-Saturday', timing: '2:40 PM – 3:20 PM' }
  }
};

/**
 * Standard College Timetable Slots
 */
export const MASTER_SLOT_DEFINITIONS: TimetableSlot[] = [
  {
    slotNumber: 1,
    periodLabel: 'Period I (10:00 – 10:40)',
    startTime: '10:00 AM',
    endTime: '10:40 AM',
    startMinutes: 10 * 60, // 600
    endMinutes: 10 * 60 + 40, // 640
    slotType: 'MDC',
    title: 'MDC (Mon-Wed) / Skill SEC (Thu-Sat)',
    description: 'Multidisciplinary on Mon/Tue/Wed; Skill Enhancement on Thu/Fri/Sat',
    dayPattern: 'Mon-Sat'
  },
  {
    slotNumber: 2,
    periodLabel: 'Period II (10:40 – 11:20)',
    startTime: '10:40 AM',
    endTime: '11:20 AM',
    startMinutes: 10 * 60 + 40, // 640
    endMinutes: 11 * 60 + 20, // 680
    slotType: 'Minor',
    title: 'Minor Course',
    description: 'Minor discipline theory lecture',
    dayPattern: 'Mon-Sat'
  },
  {
    slotNumber: 3,
    periodLabel: 'Period III (11:20 – 12:00)',
    startTime: '11:20 AM',
    endTime: '12:00 PM',
    startMinutes: 11 * 60 + 20, // 680
    endMinutes: 12 * 60, // 720
    slotType: 'Major',
    title: 'Major Course',
    description: 'Major core subject lecture',
    dayPattern: 'Mon-Sat'
  },
  {
    slotNumber: 4,
    periodLabel: 'Period IV-VII (12:00 – 02:00)',
    startTime: '12:00 PM',
    endTime: '02:00 PM',
    startMinutes: 12 * 60, // 720
    endMinutes: 14 * 60, // 840
    slotType: 'Practical',
    title: 'Practical Slots / Laboratory',
    description: 'Department lab practicals, computer labs & fieldwork hands-on sessions',
    dayPattern: 'Mon-Sat'
  },
  {
    slotNumber: 5,
    periodLabel: 'Period VIII (02:00 – 02:40)',
    startTime: '02:00 PM',
    endTime: '02:40 PM',
    startMinutes: 14 * 60, // 840
    endMinutes: 14 * 60 + 40, // 880
    slotType: 'VAC',
    title: 'Value Added Course (VAC)',
    description: 'Environmental Science / Health & Wellness / Understanding India / Digital Solutions',
    dayPattern: 'Mon-Sat'
  },
  {
    slotNumber: 6,
    periodLabel: 'Period IX (02:40 – 03:20)',
    startTime: '02:40 PM',
    endTime: '03:20 PM',
    startMinutes: 14 * 60 + 40, // 880
    endMinutes: 15 * 60 + 20, // 920
    slotType: 'AEC',
    title: 'AEC / English Communication Skills (ENL122A)',
    description: 'English Communication Skills (Sec A-F: Mon-Wed | Sec G-M: Thu-Sat)',
    dayPattern: 'Mon-Sat'
  }
];

export interface ResolvedDailySlot {
  slotNumber: number;
  periodLabel: string;
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  slotType: 'MDC' | 'Skill' | 'Minor' | 'Major' | 'Practical' | 'VAC' | 'AEC';
  subjectName: string;
  subjectCode?: string;
  room: string;
  topic: string;
  instructor: string;
  isLiveNow: boolean;
  status: 'upcoming' | 'live' | 'completed';
}

/**
 * Mutable in-memory store for dynamic schedule synced from Firestore (timetableSchedule/schedule_master)
 */
let dynamicScheduleMaster: any = null;

export function updateTimetableFromFirestore(data: any): void {
  if (!data) return;
  dynamicScheduleMaster = data;

  // If sectionMatrix is present, update / merge into SECTION_ALLOTMENTS
  if (data.sectionMatrix && typeof data.sectionMatrix === 'object') {
    Object.entries(data.sectionMatrix).forEach(([secKey, secVal]: [string, any]) => {
      const formattedKey = secKey.startsWith('Section') ? secKey : `Section ${secKey}`;
      const group: 'Group 1' | 'Group 2' = ['A', 'B', 'C', 'D', 'E', 'F'].includes(secKey.toUpperCase()) ? 'Group 1' : 'Group 2';
      
      const monWedCode = secVal.vacMonWed || 'ESE';
      const thuSatCode = secVal.vacThuSat || 'H&W';
      const vacRoom = secVal.vacRoom || secVal.majorRoom || 'Allocated Room';

      const monWedCourse = VAC_COURSES.find(c => c.code.toUpperCase().includes(monWedCode.toUpperCase()) || c.name.toLowerCase().includes(monWedCode.toLowerCase())) || {
        code: monWedCode,
        name: monWedCode === 'ESE' ? 'Environmental Science' : monWedCode === 'UIN' ? 'Understanding India' : monWedCode === 'DTSO' ? 'Digital Technological Solutions' : 'Health And Wellness'
      };

      const thuSatCourse = VAC_COURSES.find(c => c.code.toUpperCase().includes(thuSatCode.toUpperCase()) || c.name.toLowerCase().includes(thuSatCode.toLowerCase())) || {
        code: thuSatCode,
        name: thuSatCode === 'ESE' ? 'Environmental Science' : thuSatCode === 'UIN' ? 'Understanding India' : thuSatCode === 'DTSO' ? 'Digital Technological Solutions' : 'Health And Wellness'
      };

      SECTION_ALLOTMENTS[formattedKey] = {
        section: formattedKey,
        group,
        vacMonWed: {
          code: monWedCourse.code,
          name: monWedCourse.name,
          room: vacRoom,
          timing: '2:00 PM – 2:40 PM',
          period: 'Period VIII'
        },
        vacThuSat: {
          code: thuSatCourse.code,
          name: thuSatCourse.name,
          room: vacRoom,
          timing: '2:00 PM – 2:40 PM',
          period: 'Period VIII'
        },
        aecEnglish: {
          code: 'ENL122A',
          name: 'English Communication Skills',
          room: secVal.aecRoom || vacRoom,
          days: secVal.aecDays === 'Thu-Sat' ? 'Thursday-Saturday' : 'Monday-Wednesday',
          timing: '2:40 PM – 3:20 PM'
        }
      };
    });
  }
}

export function getDynamicScheduleMaster(): any {
  return dynamicScheduleMaster;
}

/**
 * Gets student's section allotment info with fallback
 */
export function getSectionAllotment(sectionName?: string): SectionAllotment {
  const norm = (sectionName || '').trim();
  if (norm && SECTION_ALLOTMENTS[norm]) {
    return SECTION_ALLOTMENTS[norm];
  }
  
  // Try case insensitive or partial match (e.g. "Section-A", "A", "sec b")
  for (const [secKey, val] of Object.entries(SECTION_ALLOTMENTS)) {
    if (norm.toLowerCase().includes(secKey.toLowerCase()) || 
        norm.toLowerCase().replace(/[^a-m]/g, '') === secKey.toLowerCase().replace(/[^a-m]/g, '')) {
      return val;
    }
  }

  // Default to Section A
  return SECTION_ALLOTMENTS['Section A'];
}

/**
 * Computes exact 6-slot daily schedule for any day of week (Monday to Saturday) for student
 */
export function getStudentDailySchedule(
  dayIndex: number, // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  userProfile?: UserProfile | null
): ResolvedDailySlot[] {
  // If Sunday, college is closed
  if (dayIndex === 0) {
    return [];
  }

  const isMonToWed = dayIndex >= 1 && dayIndex <= 3; // Mon, Tue, Wed
  const isThuToSat = dayIndex >= 4 && dayIndex <= 6; // Thu, Fri, Sat

  const secInfo = getSectionAllotment(userProfile?.section);

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return MASTER_SLOT_DEFINITIONS.map(slot => {
    let subjectName = '';
    let subjectCode: string | undefined = undefined;
    let room = 'Classroom TBA';
    let topic = 'Academic Class Session';
    let instructor = 'Department Faculty';

    if (slot.slotNumber === 1) {
      // 10:00 - 10:40: MDC (Mon-Wed) or Skill (Thu-Sat)
      if (isMonToWed) {
        subjectName = userProfile?.mdc?.trim() || 'MDC (Multidisciplinary Course)';
        topic = 'Multidisciplinary Curriculum Lecture';
        room = 'Lecture Hall 102';
        instructor = 'MDC Faculty';
      } else {
        subjectName = userProfile?.skills?.trim() || 'Skill Enhancement Course (SEC)';
        topic = 'Skill Enhancement Practical & Applied Training';
        room = 'Skill Lab / IT Studio';
        instructor = 'SEC Faculty';
      }
    } else if (slot.slotNumber === 2) {
      // 10:40 - 11:20: Minor
      subjectName = userProfile?.minor?.trim() || 'Minor Discipline Course';
      topic = 'Minor Discipline Core Lecture';
      room = 'Hall 201';
      instructor = 'Minor Course Faculty';
    } else if (slot.slotNumber === 3) {
      // 11:20 - 12:00: Major
      subjectName = userProfile?.major?.trim() || (userProfile?.department ? `${userProfile.department} Major` : 'Major Discipline Core');
      topic = 'Major Theory & Applied Studies';
      room = 'Main Dept. Room 204';
      instructor = 'Professor & Head of Dept.';
    } else if (slot.slotNumber === 4) {
      // 12:00 - 02:00: Practical Slots
      subjectName = `${userProfile?.major || userProfile?.department || 'Science/Applied'} Practicals`;
      topic = 'Laboratory Experiments & Practical Assignments';
      room = 'Department Practical Lab / Central Lab';
      instructor = 'Lab Demonstrator & Faculty';
    } else if (slot.slotNumber === 5) {
      // 2:00 - 2:40: VAC (Value Added Course - 4 subjects based on section and day)
      if (secInfo.group === 'Group 1') {
        // Sections A to F
        if (isMonToWed) {
          subjectName = 'Environmental Science';
          subjectCode = secInfo.vacMonWed.code;
          room = secInfo.vacMonWed.room;
          topic = 'Environmental Science (ESE122V) Theory';
        } else {
          subjectName = 'Health And Wellness';
          subjectCode = secInfo.vacThuSat.code;
          room = secInfo.vacThuSat.room;
          topic = 'Health And Wellness (HWO122V) Session';
        }
      } else {
        // Sections G to M (Group 2)
        if (isMonToWed) {
          subjectName = 'Understanding India';
          subjectCode = secInfo.vacMonWed.code;
          room = secInfo.vacMonWed.room;
          topic = 'Understanding India (UIN122V) Lecture';
        } else {
          subjectName = 'Digital Technological Solutions';
          subjectCode = secInfo.vacThuSat.code;
          room = secInfo.vacThuSat.room;
          topic = 'Digital Technological Solutions (DTSO122V) Lecture';
        }
      }
      instructor = 'VAC Allotted Faculty';
    } else if (slot.slotNumber === 6) {
      // 2:40 - 3:20: AEC / English Communication Skills (ENL122A)
      const isEnglishDay = (secInfo.aecEnglish.days === 'Monday-Wednesday' && isMonToWed) ||
                           (secInfo.aecEnglish.days === 'Thursday-Saturday' && isThuToSat);

      if (isEnglishDay) {
        subjectName = 'English Communication Skills';
        subjectCode = 'ENL122A';
        room = secInfo.aecEnglish.room;
        topic = `English Communication Skills (ENL122A) - ${secInfo.section}`;
        instructor = 'English Department Faculty';
      } else {
        subjectName = 'Tutorial / Library / Self-Study';
        topic = 'Guided Study & Remedial Consultation';
        room = 'Reading Hall / Library';
        instructor = 'Academic Mentor';
      }
    }

    const isLiveNow = currentMinutes >= slot.startMinutes && currentMinutes <= slot.endMinutes;
    let status: 'upcoming' | 'live' | 'completed' = 'upcoming';
    if (currentMinutes > slot.endMinutes) {
      status = 'completed';
    } else if (isLiveNow) {
      status = 'live';
    }

    return {
      slotNumber: slot.slotNumber,
      periodLabel: slot.periodLabel,
      startTime: slot.startTime,
      endTime: slot.endTime,
      startMinutes: slot.startMinutes,
      endMinutes: slot.endMinutes,
      slotType: slot.slotType,
      subjectName,
      subjectCode,
      room,
      topic,
      instructor,
      isLiveNow,
      status
    };
  });
}
