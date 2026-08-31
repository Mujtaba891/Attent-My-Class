import React, { useState } from 'react';
import { 
  Calendar, CheckCircle2, XCircle, Filter, Search, ShieldCheck, 
  Clock, MapPin, User, FileEdit, AlertCircle, Layers, BookOpen,
  GraduationCap, Building2
} from 'lucide-react';
import { AttendanceSession, AttendanceRecord, SubjectAttendanceSummary, CollegeHoliday } from '../types';
import { cleanInstructorName } from '../utils/attendance';

interface HistoryViewProps {
  sessions: AttendanceSession[];
  records: AttendanceRecord[];
  subjectSummaries?: SubjectAttendanceSummary[];
  selectedSubjectFilter?: string;
  onSelectSubjectFilter?: (subject: string) => void;
  onRequestCorrection: (session: AttendanceSession) => void;
  holidays?: CollegeHoliday[];
  onOpenHolidaysModal?: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  records,
  subjectSummaries = [],
  selectedSubjectFilter = 'ALL',
  onSelectSubjectFilter,
  onRequestCorrection,
  holidays = [],
  onOpenHolidaysModal
}) => {
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PRESENT' | 'ABSENT'>('ALL');
  const [localSubjectFilter, setLocalSubjectFilter] = useState<string>(selectedSubjectFilter || 'ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const currentSubjectFilter = onSelectSubjectFilter ? selectedSubjectFilter : localSubjectFilter;
  const handleSubjectChange = (sub: string) => {
    if (onSelectSubjectFilter) {
      onSelectSubjectFilter(sub);
    } else {
      setLocalSubjectFilter(sub);
    }
  };

  const recordMap = new Map<string, AttendanceRecord>();
  records.forEach(r => recordMap.set(r.sessionId, r));

  const sortedSessions = [...sessions].sort((a, b) => b.date.localeCompare(a.date));

  // Extract unique subjects from subjectSummaries (enrolled subjects) or sessions
  const availableSubjects = subjectSummaries.length > 0
    ? subjectSummaries.map(s => s.subject).filter(Boolean)
    : Array.from(new Set(sessions.map(s => s.subject).filter(Boolean)));

  const activeSubjectSummary = subjectSummaries.find(
    s => s.subject.toLowerCase() === currentSubjectFilter.toLowerCase()
  );

  const filteredSessions = sortedSessions.filter(session => {
    const record = recordMap.get(session.id);
    const isPresent = record?.status === 'Present' || record?.status === 'present';
    const isAbsent = !isPresent;

    if (filterStatus === 'PRESENT' && !isPresent) return false;
    if (filterStatus === 'ABSENT' && !isAbsent) return false;

    // Filter by subject
    if (currentSubjectFilter !== 'ALL') {
      if (session.subject?.toLowerCase() !== currentSubjectFilter.toLowerCase()) {
        return false;
      }
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        session.topic?.toLowerCase().includes(q) ||
        session.date?.includes(q) ||
        session.instructor?.toLowerCase().includes(q) ||
        session.subject?.toLowerCase().includes(q) ||
        session.classroom?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Complete Attendance History</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Authoritative session attendance logs, per-subject records, and faculty verification
          </p>
        </div>

        {/* Action Controls & Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          {onOpenHolidaysModal && (
            <button
              onClick={onOpenHolidaysModal}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
            >
              <Building2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Academic Holidays ({holidays.length})</span>
            </button>
          )}

          {/* Status Filter Pills */}
          <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
            <button
              onClick={() => setFilterStatus('ALL')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                filterStatus === 'ALL' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              All ({sessions.length})
            </button>
            <button
              onClick={() => setFilterStatus('PRESENT')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                filterStatus === 'PRESENT' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Present ({records.length})
            </button>
            <button
              onClick={() => setFilterStatus('ABSENT')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                filterStatus === 'ABSENT' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Absent ({Math.max(0, sessions.length - records.length)})
            </button>
          </div>
        </div>
      </div>

      {/* Subject Filter Carousel / Chips */}
      {availableSubjects.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span>Filter by Subject:</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            <button
              onClick={() => handleSubjectChange('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                currentSubjectFilter === 'ALL'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-800'
              }`}
            >
              All Subjects ({sessions.length})
            </button>

            {availableSubjects.map(sub => {
              const count = sessions.filter(s => s.subject?.toLowerCase() === sub.toLowerCase()).length;
              const subSummary = subjectSummaries.find(s => s.subject?.toLowerCase() === sub.toLowerCase());
              
              return (
                <button
                  key={sub}
                  onClick={() => handleSubjectChange(sub)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border flex items-center gap-1.5 cursor-pointer ${
                    currentSubjectFilter.toLowerCase() === sub.toLowerCase()
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-sm'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-800'
                  }`}
                >
                  <span>{sub}</span>
                  {subSummary && (
                    <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                      subSummary.percentage >= 75 ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
                    }`}>
                      {subSummary.percentage}%
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Subject Information Banner */}
      {currentSubjectFilter !== 'ALL' && activeSubjectSummary && (
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                  {activeSubjectSummary.subjectType || 'Course'}
                </span>
                {activeSubjectSummary.department && (
                  <span className="text-xs text-slate-400">• {activeSubjectSummary.department}</span>
                )}
              </div>
              <h2 className="text-lg font-bold text-white mt-0.5">{activeSubjectSummary.subject} Attendance Overview</h2>
            </div>

            <div className="flex items-baseline gap-3">
              <div className="text-right">
                <span className="text-xs text-slate-400">Subject Attendance</span>
                <p className={`text-2xl font-extrabold ${
                  activeSubjectSummary.percentage >= 75 ? 'text-emerald-400' : 'text-amber-400'
                }`}>
                  {activeSubjectSummary.percentage}%
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-slate-800/80 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Instructor: <strong>{cleanInstructorName(activeSubjectSummary.instructor)}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Room: <strong>{activeSubjectSummary.classroom || 'Classroom TBA'}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Schedule: <strong>{activeSubjectSummary.scheduleTime || 'Schedule TBA'}</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          id="history-search-input"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by topic, date (YYYY-MM-DD), instructor, room, or subject..."
          className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
        />
      </div>

      {/* Session Cards List */}
      <div className="space-y-3">
        {filteredSessions.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
            No attendance records matching your filter criteria.
          </div>
        ) : (
          filteredSessions.map(session => {
            const record = recordMap.get(session.id);
            const isPresent = record?.status === 'Present' || record?.status === 'present';
            const holidayOnDate = holidays.find(h => h.date === session.date || h.id === session.date);

            return (
              <div
                key={session.id}
                id={`session-record-${session.id}`}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-md transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-center justify-center bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 text-center min-w-[64px]">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">
                        {new Date(session.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short' })}
                      </span>
                      <span className="text-lg font-extrabold text-white leading-none">
                        {new Date(session.date + 'T12:00:00').getDate()}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-emerald-400">{session.subject}</span>
                        {session.subjectType && (
                          <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.2 rounded">
                            {session.subjectType}
                          </span>
                        )}
                        <span className="text-slate-600">•</span>
                        <span className="text-xs text-slate-400">{session.startTime} – {session.endTime}</span>
                        
                        {holidayOnDate && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 flex items-center gap-1">
                            <span>{holidayOnDate.symbol || '🎉'}</span>
                            <span>Holiday: {holidayOnDate.name}</span>
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">{session.topic}</h3>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center gap-2 self-start sm:self-center">
                    {isPresent ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-full text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Present
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 text-rose-300 border border-rose-500/20 rounded-full text-xs font-bold">
                        <XCircle className="w-3.5 h-3.5" /> Absent
                      </span>
                    )}
                  </div>
                </div>

                {/* Sub details & Actions */}
                <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-400">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex items-center gap-1 text-slate-300">
                      <User className="w-3.5 h-3.5 text-slate-500" /> {cleanInstructorName(session.instructor)}
                    </span>
                    <span className="flex items-center gap-1 text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-slate-500" /> {session.classroom}
                    </span>
                    {isPresent && record && (
                      <span className="flex items-center gap-1 text-emerald-400 font-mono">
                        <ShieldCheck className="w-3.5 h-3.5" /> 
                        {record.markedAt || record.timestamp
                          ? `Recorded at ${new Date(record.markedAt || record.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : 'Recorded'}
                      </span>
                    )}
                  </div>

                  {/* Correction Button for Absent */}
                  {!isPresent && (
                    <button
                      id={`request-correction-${session.id}`}
                      onClick={() => onRequestCorrection(session)}
                      className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-emerald-300 border border-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer self-end sm:self-auto"
                    >
                      <FileEdit className="w-3.5 h-3.5" />
                      <span>Request Correction</span>
                    </button>
                  )}
                </div>

                {/* Additional Record Meta (from Firestore) */}
                {record && (record.markedBy || record.notes || record.verificationMethod || record.method) && (
                  <div className="mt-2.5 pt-2.5 border-t border-slate-800/60 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                    {record.markedBy && (
                      <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-300">
                        Marked by: <strong>{record.markedBy}</strong>
                      </span>
                    )}
                    {record.notes && (
                      <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-emerald-400">
                        Note: <strong>{record.notes}</strong>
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
            );
          })
        )}
      </div>

    </div>
  );
};

