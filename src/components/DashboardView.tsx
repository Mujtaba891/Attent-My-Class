import React, { useState } from 'react';
import { 
  CheckCircle2, XCircle, Clock, Calendar, BookOpen, User, 
  MapPin, AlertTriangle, TrendingUp, Sparkles, ChevronRight,
  ShieldCheck, FileText, BarChart3, QrCode, Layers, GraduationCap,
  Building2, Phone, Mail, Award, CheckCircle, Sun, Moon
} from 'lucide-react';
import { 
  UserProfile, AttendanceSession, AttendanceRecord, AttendanceStats, 
  TeacherProfile, SubjectAttendanceSummary, CollegeHoliday 
} from '../types';
import { checkAttendanceWindowStatus, cleanInstructorName } from '../utils/attendance';
import { TimetableScheduleCard } from './TimetableScheduleCard';
import { VacAecScheduleModal } from './VacAecScheduleModal';

interface DashboardViewProps {
  userProfile: UserProfile;
  todaySessions: AttendanceSession[];
  todayRecords: AttendanceRecord[];
  stats: AttendanceStats;
  teachers: TeacherProfile[];
  subjectSummaries: SubjectAttendanceSummary[];
  holidays?: CollegeHoliday[];
  todayHoliday?: CollegeHoliday | null;
  onOpenHolidaysModal?: () => void;
  onOpenQRScanner: () => void;
  onNavigateTab: (tab: string) => void;
  onRequestCorrection: (session: AttendanceSession) => void;
  onTrackSubjectInHistory: (subjectName: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  userProfile,
  todaySessions,
  todayRecords,
  stats,
  teachers,
  subjectSummaries,
  holidays = [],
  todayHoliday = null,
  onOpenHolidaysModal,
  onOpenQRScanner,
  onNavigateTab,
  onRequestCorrection,
  onTrackSubjectInHistory
}) => {
  const [showVacAecModal, setShowVacAecModal] = useState<boolean>(false);

  // Check if any attendance recorded for today's sessions
  const isPresentToday = todayRecords.some(r => r.status === 'Present' || r.status === 'present');

  // Minimum required college attendance is typically 75%
  const isBelowThreshold = stats.percentage < 75 && stats.totalClasses > 0;

  // Active subject title
  const activeCourseName = userProfile.mdc || userProfile.major || userProfile.course || 'Undergraduate Programme';

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-48 h-48 sm:w-64 sm:h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="text-[10px] sm:text-xs font-semibold px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                {userProfile.semester || 'Sem 1'}{userProfile.section ? ` • Sec ${userProfile.section.toUpperCase()}` : ''}
              </span>
              <span className="text-[10px] sm:text-xs font-mono text-slate-400">
                {userProfile.rollNumber || userProfile.institutionalId || userProfile.studentId}
              </span>
              {teachers.length > 0 && (
                <span className="text-[10px] sm:text-xs font-medium px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full hidden sm:inline-flex items-center gap-1">
                  <Building2 className="w-3 h-3" /> {teachers[0].department || 'College Faculty'}
                </span>
              )}
              {todayHoliday && (
                <span className="text-[10px] sm:text-xs font-bold px-2 py-0.5 bg-amber-500/15 text-amber-300 border border-amber-500/30 rounded-full inline-flex items-center gap-1">
                  <span>{todayHoliday.symbol || '🎉'}</span>
                  <span>Holiday Today</span>
                </span>
              )}
            </div>
            
            <h1 className="text-base sm:text-xl font-bold text-white tracking-tight">
              Welcome back, {userProfile.fullName}
            </h1>
            
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs text-slate-300">
              {userProfile.major && (
                <span>Major: <strong className="text-slate-100">{userProfile.major}</strong></span>
              )}
              {userProfile.minor && (
                <span>• Minor: <span className="text-slate-300">{userProfile.minor}</span></span>
              )}
              {userProfile.mdc && (
                <span className="text-emerald-400 font-medium">• MDC: {userProfile.mdc}</span>
              )}
              {!userProfile.major && !userProfile.mdc && (
                <span className="text-slate-400">Course: {userProfile.course || 'Undergraduate Programme'}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0 pt-1 sm:pt-0">
            {onOpenHolidaysModal && (
              <button
                onClick={onOpenHolidaysModal}
                className="flex-1 sm:flex-initial px-3 py-1.5 sm:px-3.5 sm:py-2 bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white font-semibold text-[11px] sm:text-xs rounded-xl border border-slate-700 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                <span>Holidays</span>
              </button>
            )}
            
            <button
              id="dashboard-scan-btn"
              onClick={onOpenQRScanner}
              className="flex-1 sm:flex-initial px-3.5 py-1.5 sm:px-4 sm:py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm rounded-xl shadow-md hover:shadow-emerald-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{isPresentToday ? 'Scan Again' : 'Scan Classroom QR'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 🌟 TODAY IS AN OFFICIAL HOLIDAY / INSTITUTE CLOSED SPOTLIGHT BANNER */}
      {todayHoliday && (
        <div className="p-3 sm:p-4 bg-gradient-to-r from-emerald-950/70 via-slate-900 to-teal-950/60 border border-emerald-500/40 rounded-xl sm:rounded-2xl shadow-md space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-xl sm:text-2xl shrink-0 shadow-inner">
                {todayHoliday.symbol || '🎉'}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold uppercase rounded bg-emerald-500 text-slate-950">
                    Institute Closed Today
                  </span>
                  <span className="text-[10px] sm:text-xs text-emerald-400 font-medium truncate">
                    {todayHoliday.typeLabel || 'Gazetted Holiday'}
                  </span>
                </div>
                <h2 className="text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                  {todayHoliday.name}
                </h2>
                {todayHoliday.description && (
                  <p className="text-[10px] sm:text-xs text-slate-300 line-clamp-1 sm:line-clamp-2">
                    {todayHoliday.description}
                  </p>
                )}
              </div>
            </div>

            {onOpenHolidaysModal && (
              <button
                onClick={onOpenHolidaysModal}
                className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-[10px] sm:text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <Calendar className="w-3 h-3 text-emerald-400" />
                <span className="hidden sm:inline">All Holidays</span>
                <span className="sm:hidden">Calendar</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-emerald-400/90 pt-1.5 border-t border-emerald-500/15">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Regular classes are off today. Attendance is suspended.</span>
          </div>
        </div>
      )}

      {/* Attendance Warning if below 75% */}
      {isBelowThreshold && (
        <div className="p-4 bg-amber-950/40 border border-amber-500/40 rounded-xl flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-300">Attendance Warning: Below 75% Threshold</p>
            <p className="text-amber-200/80 mt-0.5">
              Your overall course attendance is currently <strong>{stats.percentage}%</strong>. College regulations mandate a minimum 75% attendance to qualify for semester examinations.
            </p>
          </div>
        </div>
      )}

      {/* 4 Core Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Overall Percentage */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Overall Attendance</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl sm:text-3xl font-extrabold ${stats.percentage >= 75 ? 'text-emerald-400' : 'text-amber-400'}`}>
              {stats.percentage}%
            </span>
            <span className="text-xs text-slate-400">of total classes</span>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${stats.percentage >= 75 ? 'bg-emerald-500' : 'bg-amber-500'}`}
              style={{ width: `${Math.min(100, stats.percentage)}%` }}
            />
          </div>
        </div>

        {/* Total Classes */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Lectures</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-white">{stats.totalClasses}</span>
            <span className="text-xs text-slate-400">sessions recorded</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-3 truncate">{activeCourseName}</p>
        </div>

        {/* Present Count */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Attended / Present</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-emerald-400">{stats.presentCount}</span>
            <span className="text-xs text-slate-400">classes</span>
          </div>
          <p className="text-[11px] text-emerald-400 font-medium mt-3">Verified via QR Session</p>
        </div>

        {/* Absent Count */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm">
          <div className="flex justify-between items-start mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Missed / Absent</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-400 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-rose-400">{stats.absentCount}</span>
            <span className="text-xs text-slate-400">classes</span>
          </div>
          <button 
            onClick={() => onNavigateTab('requests')}
            className="text-[11px] text-slate-300 hover:text-emerald-400 font-medium mt-3 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>Request Correction</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* 📚 HAR SUBJECT KI ATTENDANCE TRACKER (Per-Subject Attendance & Faculty Details from Firestore) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Subject-wise Attendance & Faculty Tracker</h2>
              <p className="text-xs text-slate-400">
                Track your attendance percentage, assigned classroom, timings, and instructor for every subject
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-400 bg-slate-950 px-3 py-1 rounded-full border border-slate-800 self-start sm:self-auto">
            {subjectSummaries.length} {subjectSummaries.length === 1 ? 'Subject' : 'Subjects'} Enrolled
          </span>
        </div>

        {/* Subject Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjectSummaries.map((sub, idx) => {
            const isGood = sub.percentage >= 75;
            const isWarning = sub.percentage >= 60 && sub.percentage < 75;
            
            return (
              <div 
                key={`${sub.subject}_${sub.subjectType || idx}`}
                className="bg-slate-950/80 hover:bg-slate-950 border border-slate-800/90 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between transition-all shadow-sm"
              >
                <div>
                  {/* Header: Subject & Type Badge */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                          {sub.subjectType || 'Course'}
                        </span>
                        {sub.department && (
                          <span className="text-[10px] text-slate-500">• {sub.department}</span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-white mt-0.5">{sub.subject}</h3>
                    </div>

                    <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border shrink-0 ${
                      sub.totalClasses === 0 
                        ? 'bg-slate-800 text-slate-400 border-slate-700'
                        : isGood
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : isWarning
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                    }`}>
                      {sub.totalClasses === 0 ? 'No Lectures' : `${sub.percentage}%`}
                    </span>
                  </div>

                  {/* Faculty, Room, Time metadata (From Firestore) */}
                  <div className="space-y-1.5 py-2.5 my-2 border-y border-slate-800/80 text-xs text-slate-300">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        <strong className="text-slate-200">Instructor:</strong> {cleanInstructorName(sub.instructor)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        <strong className="text-slate-200">Room:</strong> {sub.classroom || 'Classroom TBA'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        <strong className="text-slate-200">Time:</strong> {sub.scheduleTime || 'Schedule TBA'}
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar & Class Counts */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Total: <strong className="text-slate-200">{sub.totalClasses}</strong></span>
                      <span>Attended: <strong className="text-emerald-400">{sub.presentCount}</strong></span>
                      <span>Missed: <strong className="text-rose-400">{sub.absentCount}</strong></span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          sub.totalClasses === 0 
                            ? 'bg-slate-700'
                            : isGood 
                              ? 'bg-emerald-500' 
                              : isWarning 
                                ? 'bg-amber-500' 
                                : 'bg-rose-500'
                        }`}
                        style={{ width: `${sub.totalClasses === 0 ? 0 : Math.min(100, sub.percentage)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Action: Track History */}
                <button
                  onClick={() => onTrackSubjectInHistory(sub.subject)}
                  className="mt-3.5 w-full py-1.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-semibold text-emerald-400 hover:text-emerald-300 rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Track {sub.subject} History</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 📅 DAILY MASTER TIMETABLE & LECTURE SLOTS (10:00 AM - 3:20 PM) */}
      <TimetableScheduleCard
        userProfile={userProfile}
        holidays={holidays}
        todayHoliday={todayHoliday}
        onOpenHolidaysModal={onOpenHolidaysModal}
        onOpenVacAecModal={() => setShowVacAecModal(true)}
        onOpenQRScanner={onOpenQRScanner}
      />

      {/* Main Row: Today's Classroom Session Card & Periodic Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Today's Classroom Live Sessions (Span 2) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Today's Class Sessions</h2>
                  <p className="text-xs text-slate-400">
                    {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                  </p>
                </div>
              </div>

              {todayHoliday && (
                <span className="text-[11px] font-bold px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full flex items-center gap-1.5">
                  <span>{todayHoliday.symbol || '🏛️'}</span>
                  <span>Institute Closed</span>
                </span>
              )}
            </div>

            <div className="p-5 space-y-6">
              {todayHoliday?.isCollegeClosed ? (
                <div className="text-center py-10 px-4 bg-slate-950/60 rounded-2xl border border-emerald-500/30 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-2xl">
                    {todayHoliday.symbol || '🎉'}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">
                      Institute Closed: {todayHoliday.name}
                    </h3>
                    <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
                      {todayHoliday.description || 'Classes and attendance sessions are suspended in observance of the official holiday.'}
                    </p>
                  </div>
                  {onOpenHolidaysModal && (
                    <button
                      onClick={onOpenHolidaysModal}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-colors inline-flex items-center gap-2 cursor-pointer mt-2"
                    >
                      <Calendar className="w-4 h-4 text-emerald-400" />
                      <span>View All Academic Holidays</span>
                    </button>
                  )}
                </div>
              ) : todaySessions.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-sm bg-slate-950/50 rounded-xl border border-slate-800/50">
                  No classes scheduled for today.
                </div>
              ) : (
                todaySessions.map(session => {
                  const windowStatus = checkAttendanceWindowStatus(session);
                  const record = todayRecords.find(r => r.sessionId === session.id);
                  const isPresent = record?.status === 'Present' || record?.status === 'present';
                  
                  return (
                    <div key={session.id} className="relative pb-6 last:pb-0 border-b border-slate-800 last:border-0 mb-6 last:mb-0">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                        <div>
                          <span className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
                            {session.subjectType ? `${session.subjectType} - ` : ''}{session.subject || 'Course Lecture'}
                          </span>
                          <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">{session.topic}</h3>
                        </div>
                        
                        {/* Live State Badge */}
                        {isPresent ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Present
                          </span>
                        ) : windowStatus.status === 'OPEN' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full text-xs font-bold animate-pulse">
                            <Clock className="w-3.5 h-3.5" /> Window Open ({session.startTime}–{session.endTime})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-800 text-slate-400 border border-slate-700 rounded-full text-xs font-medium">
                            <Clock className="w-3.5 h-3.5" /> Window Closed
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 mb-4">
                        <div className="flex items-center gap-2 text-slate-300">
                          <User className="w-4 h-4 text-slate-400 shrink-0" />
                          <div>
                            <p className="text-[10px] text-slate-400">Instructor</p>
                            <p className="font-semibold truncate">{cleanInstructorName(session.instructor)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-slate-300">
                          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                          <div>
                            <p className="text-[10px] text-slate-400">Classroom / Hall</p>
                            <p className="font-semibold truncate">{session.classroom}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-slate-300">
                          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                          <div>
                            <p className="text-[10px] text-slate-400">Time Window</p>
                            <p className="font-semibold">{session.startTime} – {session.endTime}</p>
                          </div>
                        </div>
                      </div>

                      {/* Status details */}
                      {isPresent && record ? (
                        <div className="p-3.5 bg-emerald-950/30 border border-emerald-500/40 rounded-xl space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-emerald-300">
                              <ShieldCheck className="w-4 h-4 text-emerald-400" />
                              <span>
                                Attendance recorded at <strong>{new Date(record.markedAt || record.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong>
                              </span>
                            </div>
                            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/20">
                              STATUS: PRESENT
                            </span>
                          </div>
                          {(record.markedBy || record.notes || record.verificationMethod || record.method) && (
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 pt-1 border-t border-emerald-500/20">
                              {record.markedBy && (
                                <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-300">
                                  Marked by: <strong>{record.markedBy}</strong>
                                </span>
                              )}
                              {record.notes && (
                                <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-emerald-400">
                                  Note: {record.notes}
                                </span>
                              )}
                              {(record.verificationMethod || record.method) && (
                                <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-400 font-mono">
                                  Method: {record.verificationMethod || record.method}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div className="text-slate-300">
                            <p className="font-semibold text-slate-100">Attendance not recorded</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">{windowStatus?.message || 'Scan your classroom QR code to record attendance.'}</p>
                          </div>
                          {windowStatus.status === 'CLOSED' ? (
                            <button
                              onClick={() => onRequestCorrection(session)}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg transition-colors whitespace-nowrap text-[11px] font-medium"
                            >
                              Request Correction
                            </button>
                          ) : (
                            <button
                              onClick={onOpenQRScanner}
                              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow whitespace-nowrap"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Scan QR</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Weekly & Monthly Summary Breakdown & Faculty Directory */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">Periodic Breakdown</h2>
            </div>

            {/* Weekly Block */}
            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-xs">
              <div className="flex justify-between items-center mb-1">
                <span className="font-semibold text-slate-300">This Week</span>
                <span className="font-bold text-emerald-400">{stats.weeklyPercentage}%</span>
              </div>
              <div className="flex justify-between text-slate-400 text-[11px] mb-2">
                <span>Classes: {stats.weeklyTotal}</span>
                <span>Present: <strong className="text-emerald-400">{stats.weeklyPresent}</strong></span>
                <span>Absent: <strong className="text-rose-400">{stats.weeklyAbsent}</strong></span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full" 
                  style={{ width: `${Math.min(100, stats.weeklyPercentage)}%` }}
                />
              </div>
            </div>

            {/* Monthly Block */}
            <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 text-xs">
              <div className="flex justify-between items-center mb-1">
                <span className="font-semibold text-slate-300">This Month ({new Date().toLocaleString(undefined, { month: 'long' })})</span>
                <span className="font-bold text-emerald-400">{stats.monthlyPercentage}%</span>
              </div>
              <div className="flex justify-between text-slate-400 text-[11px] mb-2">
                <span>Classes: {stats.monthlyTotal}</span>
                <span>Present: <strong className="text-emerald-400">{stats.monthlyPresent}</strong></span>
                <span>Absent: <strong className="text-rose-400">{stats.monthlyAbsent}</strong></span>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 rounded-full" 
                  style={{ width: `${Math.min(100, stats.monthlyPercentage)}%` }}
                />
              </div>
            </div>

            {/* Quick Action Link */}
            <button
              onClick={() => onNavigateTab('history')}
              className="w-full py-2 bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>View Full Attendance History</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Faculty Info Card (Firestore Sync) */}
          {teachers.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
                <GraduationCap className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Faculty & Department</h3>
              </div>

              {teachers.slice(0, 2).map((teacher) => (
                <div key={teacher.uid} className="bg-slate-950/70 p-3 rounded-xl border border-slate-800/80 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">
                      {teacher.designation ? `${teacher.designation} ` : ''}{teacher.name}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/20">
                      {teacher.assignedSubject || 'Faculty'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">{teacher.department || 'Department Faculty'}</p>
                  {teacher.officeLocation && (
                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Building2 className="w-3 h-3 text-slate-500" /> Office: {teacher.officeLocation}
                    </p>
                  )}
                  {teacher.assignedRoom && (
                    <p className="text-[11px] text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-500" /> Lecture Room: {teacher.assignedRoom}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

        </div>

      </div>

      {/* Official Master VAC & AEC Room Allotment Directory Modal */}
      <VacAecScheduleModal
        isOpen={showVacAecModal}
        onClose={() => setShowVacAecModal(false)}
        userSection={userProfile?.section}
      />

    </div>
  );
};

