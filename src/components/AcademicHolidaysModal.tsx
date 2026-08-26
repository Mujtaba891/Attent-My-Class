import React, { useState, useMemo } from 'react';
import { 
  X, Calendar as CalendarIcon, ChevronLeft, ChevronRight, Sparkles, 
  Search, Filter, Clock, MapPin, Building2, BookOpen, Layers,
  CheckCircle2, XCircle, Sun, Moon, Info, ShieldCheck, List
} from 'lucide-react';
import { CollegeHoliday, UserProfile, AttendanceRecord } from '../types';
import { formatDateToYYYYMMDD, formatHolidayDisplayDate } from '../data/holidaysData';
import { getStudentDailySchedule, getSectionAllotment } from '../data/timetableData';

interface AcademicHolidaysModalProps {
  isOpen: boolean;
  onClose: () => void;
  holidays: CollegeHoliday[];
  todayHoliday?: CollegeHoliday | null;
  userProfile?: UserProfile | null;
  records?: AttendanceRecord[];
}

type ModalViewMode = 'CALENDAR' | 'LIST';
type HolidayFilterTab = 'ALL' | 'UPCOMING' | 'GAZETTED' | 'NATIONAL' | 'CLOSED';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAY_NAMES = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

export const AcademicHolidaysModal: React.FC<AcademicHolidaysModalProps> = ({
  isOpen,
  onClose,
  holidays,
  todayHoliday,
  userProfile,
  records = []
}) => {
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => formatDateToYYYYMMDD(today), [today]);

  // Current calendar view month and year
  const [currentYear, setCurrentYear] = useState<number>(() => today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(() => today.getMonth());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => todayStr);
  const [viewMode, setViewMode] = useState<ModalViewMode>('CALENDAR');

  // List search & filters
  const [activeListTab, setActiveListTab] = useState<HolidayFilterTab>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Map of holiday by date string "YYYY-MM-DD"
  const holidaysMap = useMemo(() => {
    const map = new Map<string, CollegeHoliday>();
    holidays.forEach(h => {
      map.set(h.date, h);
    });
    return map;
  }, [holidays]);

  // Set of dates where student marked attendance
  const attendanceRecordDates = useMemo(() => {
    const presentDates = new Set<string>();
    records.forEach(r => {
      if (r.status === 'Present' || r.status === 'present') {
        if (r.timestamp) {
          try {
            const d = new Date(r.timestamp);
            presentDates.add(formatDateToYYYYMMDD(d));
          } catch (e) {
            // ignore
          }
        }
      }
    });
    return presentDates;
  }, [records]);

  // Month navigation helpers
  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(prev => prev - 1);
    } else {
      setCurrentMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(prev => prev + 1);
    } else {
      setCurrentMonth(prev => prev + 1);
    }
  };

  const handleGoToToday = () => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setCurrentMonth(now.getMonth());
    setSelectedDateStr(formatDateToYYYYMMDD(now));
  };

  // Build calendar matrix (Monday to Sunday)
  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
    const lastDayOfMonth = new Date(currentYear, currentMonth + 1, 0);

    const firstDayWeekday = (firstDayOfMonth.getDay() + 6) % 7;
    const daysInMonth = lastDayOfMonth.getDate();

    const prevMonthLastDay = new Date(currentYear, currentMonth, 0).getDate();
    const cells: Array<{
      dateNumber: number;
      dateStr: string;
      isCurrentMonth: boolean;
      isSunday: boolean;
      dayOfWeekIndex: number;
      holiday?: CollegeHoliday;
      isPresent?: boolean;
    }> = [];

    // 1. Previous month padding
    for (let i = firstDayWeekday - 1; i >= 0; i--) {
      const dayNum = prevMonthLastDay - i;
      const prevDate = new Date(currentYear, currentMonth - 1, dayNum);
      const dateStr = formatDateToYYYYMMDD(prevDate);
      const dayOfWeek = prevDate.getDay();
      cells.push({
        dateNumber: dayNum,
        dateStr,
        isCurrentMonth: false,
        isSunday: dayOfWeek === 0,
        dayOfWeekIndex: dayOfWeek,
        holiday: holidaysMap.get(dateStr),
        isPresent: attendanceRecordDates.has(dateStr)
      });
    }

    // 2. Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const thisDate = new Date(currentYear, currentMonth, d);
      const dateStr = formatDateToYYYYMMDD(thisDate);
      const dayOfWeek = thisDate.getDay();
      cells.push({
        dateNumber: d,
        dateStr,
        isCurrentMonth: true,
        isSunday: dayOfWeek === 0,
        dayOfWeekIndex: dayOfWeek,
        holiday: holidaysMap.get(dateStr),
        isPresent: attendanceRecordDates.has(dateStr)
      });
    }

    // 3. Next month trailing padding to complete the 7x5 or 7x6 grid
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const nextDate = new Date(currentYear, currentMonth + 1, i);
      const dateStr = formatDateToYYYYMMDD(nextDate);
      const dayOfWeek = nextDate.getDay();
      cells.push({
        dateNumber: i,
        dateStr,
        isCurrentMonth: false,
        isSunday: dayOfWeek === 0,
        dayOfWeekIndex: dayOfWeek,
        holiday: holidaysMap.get(dateStr),
        isPresent: attendanceRecordDates.has(dateStr)
      });
    }

    return cells;
  }, [currentYear, currentMonth, holidaysMap, attendanceRecordDates]);

  // Selected date info for the right inspector panel
  const selectedDateObj = useMemo(() => {
    const [y, m, d] = selectedDateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }, [selectedDateStr]);

  const selectedHoliday = useMemo(() => {
    return holidaysMap.get(selectedDateStr);
  }, [holidaysMap, selectedDateStr]);

  const isSelectedSunday = useMemo(() => {
    return selectedDateObj.getDay() === 0;
  }, [selectedDateObj]);

  const selectedFormattedDate = useMemo(() => {
    return selectedDateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }, [selectedDateObj]);

  // Fetch timetable slots for the selected date
  const dailySlots = useMemo(() => {
    if (selectedHoliday || isSelectedSunday) {
      return [];
    }
    return getStudentDailySchedule(selectedDateObj, userProfile?.section || 'Section A');
  }, [selectedDateObj, selectedHoliday, isSelectedSunday, userProfile]);

  const sectionAllotment = useMemo(() => {
    return getSectionAllotment(userProfile?.section || 'Section A');
  }, [userProfile]);

  // Filtered holidays for List View
  const filteredListHolidays = useMemo(() => {
    return holidays.filter(h => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = h.name.toLowerCase().includes(q);
        const matchDesc = (h.description || '').toLowerCase().includes(q);
        const matchDate = h.date.includes(q);
        if (!matchName && !matchDesc && !matchDate) return false;
      }

      if (activeListTab === 'UPCOMING') {
        return h.date >= todayStr;
      }
      if (activeListTab === 'GAZETTED') {
        return h.type === 'GAZETTED';
      }
      if (activeListTab === 'NATIONAL') {
        return h.type === 'NATIONAL';
      }
      if (activeListTab === 'CLOSED') {
        return h.isCollegeClosed;
      }
      return true;
    });
  }, [holidays, searchQuery, activeListTab, todayStr]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[96vh] text-slate-100">
        
        {/* Top Header Bar */}
        <div className="px-3.5 sm:px-6 py-3 sm:py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/95 sticky top-0 z-20 backdrop-blur">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <CalendarIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base md:text-lg font-bold text-white tracking-tight truncate">
                  Academic Calendar & Holidays
                </h2>
                <span className="text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hidden sm:inline-flex">
                  2025–2026 Session
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-slate-400 hidden sm:block truncate">
                University timetable periods, gazetted holidays, and festive recesses
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-950 p-0.5 sm:p-1 rounded-xl border border-slate-800 text-xs font-semibold">
              <button
                onClick={() => setViewMode('CALENDAR')}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer text-[11px] sm:text-xs ${
                  viewMode === 'CALENDAR' ? 'bg-emerald-600 text-white shadow-sm font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Calendar</span>
              </button>
              <button
                onClick={() => setViewMode('LIST')}
                className={`px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer text-[11px] sm:text-xs ${
                  viewMode === 'LIST' ? 'bg-emerald-600 text-white shadow-sm font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">List</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 sm:p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-2.5 sm:p-5">
          {viewMode === 'CALENDAR' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
              
              {/* Left Column (Calendar Grid) */}
              <div className="lg:col-span-7 xl:col-span-7 bg-slate-950/70 border border-slate-800/80 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 flex flex-col gap-2.5 sm:gap-4 shadow-inner">
                
                {/* Month Navigator Header */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/60">
                  <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg sm:rounded-xl p-0.5 shadow-sm">
                    <button
                      onClick={handlePrevMonth}
                      className="p-1.5 sm:p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-md sm:rounded-lg transition-colors cursor-pointer"
                      title="Previous Month"
                      aria-label="Previous Month"
                    >
                      <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                    <div className="px-2 sm:px-3 py-0.5 sm:py-1 min-w-[110px] sm:min-w-[130px] text-center">
                      <span className="text-xs sm:text-sm font-bold text-white tracking-wide">
                        {MONTH_NAMES[currentMonth]} {currentYear}
                      </span>
                    </div>
                    <button
                      onClick={handleNextMonth}
                      className="p-1.5 sm:p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-md sm:rounded-lg transition-colors cursor-pointer"
                      title="Next Month"
                      aria-label="Next Month"
                    >
                      <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </button>
                  </div>

                  <button
                    onClick={handleGoToToday}
                    className="px-2 py-1 sm:px-2.5 sm:py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-emerald-400 border border-slate-800 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-semibold transition-colors cursor-pointer"
                    title="Jump to Today"
                  >
                    Today
                  </button>
                </div>

                {/* Legend Indicators */}
                <div className="flex items-center justify-center sm:justify-start gap-2.5 sm:gap-3 text-[10px] sm:text-[11px] font-medium text-slate-400 flex-wrap">
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                    <span>Present</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                    <span>Holiday</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-slate-600 inline-block" />
                    <span>Sunday</span>
                  </div>
                </div>

                {/* Days of Week Header Row (MON to SUN) */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {WEEKDAY_NAMES.map((wday) => (
                    <div
                      key={wday}
                      className={`text-[9px] sm:text-xs font-bold py-1 uppercase tracking-wider ${
                        wday === 'SUN' ? 'text-slate-500' : 'text-slate-300'
                      }`}
                    >
                      {wday}
                    </div>
                  ))}
                </div>

                {/* 7-Column Calendar Grid Cells */}
                <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                  {calendarCells.map((cell, idx) => {
                    const isSelected = cell.dateStr === selectedDateStr;
                    const isTodayCell = cell.dateStr === todayStr;
                    const isHoliday = !!cell.holiday;
                    const isSunday = cell.isSunday;
                    const isMonWed = cell.dayOfWeekIndex >= 1 && cell.dayOfWeekIndex <= 3;
                    const isThuSat = cell.dayOfWeekIndex >= 4 && cell.dayOfWeekIndex <= 6;

                    return (
                      <button
                        key={`${cell.dateStr}-${idx}`}
                        type="button"
                        onClick={() => setSelectedDateStr(cell.dateStr)}
                        className={`min-h-[44px] sm:min-h-[68px] p-1 sm:p-2 rounded-lg sm:rounded-xl border text-left flex flex-col justify-between transition-all relative overflow-hidden group cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-emerald-400 bg-emerald-950/60 border-emerald-500 shadow-md'
                            : isHoliday
                            ? 'bg-amber-950/30 border-amber-500/40 hover:border-amber-500/70'
                            : isSunday
                            ? 'bg-slate-950/40 border-slate-900/80 hover:border-slate-800'
                            : cell.isCurrentMonth
                            ? 'bg-slate-900/90 border-slate-800/80 hover:border-slate-700 hover:bg-slate-800/70'
                            : 'bg-slate-950/20 border-slate-900/50 opacity-30'
                        }`}
                      >
                        {/* Top: Date Number & Badges */}
                        <div className="flex items-center justify-between w-full">
                          <span
                            className={`text-[11px] sm:text-xs font-bold ${
                              isSelected
                                ? 'text-emerald-300 font-extrabold'
                                : isTodayCell
                                ? 'text-emerald-400'
                                : cell.isCurrentMonth
                                ? 'text-slate-200'
                                : 'text-slate-600'
                            }`}
                          >
                            {cell.dateNumber}
                          </span>

                          <div className="flex items-center gap-0.5">
                            {cell.isPresent && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            )}
                            {isHoliday && (
                              <span className="text-[10px] sm:text-xs">{cell.holiday?.symbol || '✨'}</span>
                            )}
                          </div>
                        </div>

                        {/* Bottom: Compact indicator on mobile vs text on desktop */}
                        <div className="w-full">
                          {isHoliday ? (
                            <div className="sm:px-1 sm:py-0.5 rounded sm:bg-amber-500/20 text-amber-300 sm:border sm:border-amber-500/30 text-[9px] font-semibold truncate">
                              <span className="hidden sm:inline truncate">{cell.holiday?.name}</span>
                              <span className="sm:hidden w-1.5 h-1.5 rounded-full bg-amber-400 block mx-auto mt-0.5" />
                            </div>
                          ) : isSunday ? (
                            <span className="hidden sm:block text-[9px] text-slate-500 font-semibold tracking-wider">
                              SUN
                            </span>
                          ) : (
                            <div className="hidden sm:flex items-center justify-between text-[9px] text-slate-400">
                              <span className="font-mono text-slate-400">
                                {isMonWed ? 'MDC' : isThuSat ? 'Skill' : ''}
                              </span>
                            </div>
                          )}
                        </div>

                        {isTodayCell && !isSelected && (
                          <div className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="text-[10px] sm:text-[11px] text-slate-500 text-center">
                  Tap any date to inspect daily timetable & holiday details.
                </div>
              </div>

              {/* Right Column (Daily Period Schedule & Inspector) */}
              <div className="lg:col-span-5 xl:col-span-5 bg-slate-950/90 border border-slate-800 rounded-xl sm:rounded-2xl p-3 sm:p-4 flex flex-col gap-3 shadow-xl">
                
                {/* Inspector Header */}
                <div className="border-b border-slate-800 pb-2.5">
                  <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase text-emerald-400 font-mono">
                    <span>PERIOD SCHEDULE</span>
                    <span>{selectedDateStr}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white mt-0.5">
                    {selectedFormattedDate}
                  </h3>
                </div>

                {/* Condition 1: Official Holiday */}
                {selectedHoliday && (
                  <div className="p-3 sm:p-3.5 bg-gradient-to-br from-amber-950/50 via-slate-900 to-slate-900 border border-amber-500/40 rounded-xl shadow-md space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[9px] sm:text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                        <span>{selectedHoliday.symbol || '✨'}</span>
                        <span>{selectedHoliday.typeLabel || 'Holiday'}</span>
                      </span>
                      <span className="text-[9px] sm:text-[10px] font-bold text-amber-400 font-mono uppercase">
                        CLASSES SUSPENDED
                      </span>
                    </div>

                    <h4 className="text-xs sm:text-sm font-bold text-white">
                      {selectedHoliday.name}
                    </h4>

                    {selectedHoliday.description && (
                      <p className="text-[11px] text-slate-300 line-clamp-2">
                        {selectedHoliday.description}
                      </p>
                    )}

                    <div className="pt-1.5 border-t border-amber-500/20 flex items-center justify-between text-[10px] sm:text-[11px] text-amber-300 font-mono">
                      <span>Campus Closed</span>
                      <span className="font-bold text-amber-400">Official Holiday</span>
                    </div>
                  </div>
                )}

                {/* Condition 2: Sunday */}
                {!selectedHoliday && isSelectedSunday && (
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl">
                    <div className="flex items-center gap-1.5 text-slate-400 text-[11px] font-semibold mb-0.5">
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      <span>Weekly Academic Recess</span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-white">Sunday – Campus Closed</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      No regular lectures or lab sessions are scheduled on Sundays.
                    </p>
                  </div>
                )}

                {/* Timetable Periods Header */}
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
                  <span>TIMETABLE PERIODS ({dailySlots.length})</span>
                  <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/30 font-mono">
                    SEC {userProfile?.section?.toUpperCase() || 'A'}
                  </span>
                </div>

                {/* Slots List */}
                {dailySlots.length === 0 ? (
                  <div className="p-4 bg-slate-900/60 border border-slate-800/80 rounded-xl text-center flex flex-col items-center justify-center gap-1.5">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    <span className="text-xs sm:text-sm font-bold text-white">No Periods Scheduled</span>
                    <span className="text-[11px] text-slate-400">
                      {selectedHoliday ? `Enjoy ${selectedHoliday.name} (${selectedHoliday.symbol || '🎉'})` : 'Enjoy your recess!'}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-1.5 sm:space-y-2 max-h-[220px] sm:max-h-[260px] overflow-y-auto pr-1">
                    {dailySlots.map((slot) => (
                      <div
                        key={slot.slotNumber}
                        className="p-2 sm:p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-lg sm:rounded-xl transition-colors"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono shrink-0">
                              P{slot.slotNumber}
                            </span>
                            <span className="text-[11px] sm:text-xs font-semibold text-white truncate">{slot.subjectName}</span>
                          </div>
                          <span className="text-[10px] sm:text-[11px] font-mono text-emerald-400 font-bold shrink-0">
                            {slot.startTime}–{slot.endTime}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-400">
                          <span>Room: <strong className="text-slate-200 font-mono">{slot.room}</strong></span>
                          <span className="truncate max-w-[120px]">{slot.topic}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Weekly Structure Quick Reference */}
                <div className="p-2.5 bg-slate-900/60 border border-slate-800 rounded-xl text-[10px] sm:text-[11px] space-y-1">
                  <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                    <BookOpen className="w-3 h-3" />
                    <span>Weekly Structure</span>
                  </div>
                  <div className="text-slate-400 grid grid-cols-2 gap-x-2 gap-y-0.5">
                    <div>• 10:00: MDC / Skill</div>
                    <div>• 10:40: Minor</div>
                    <div>• 11:20: Major</div>
                    <div>• 12:00: Practicals</div>
                    <div>• 02:00: VAC</div>
                    <div>• 02:40: AEC</div>
                  </div>
                </div>

              </div>

            </div>
          ) : (
            /* Holiday List View */
            <div className="space-y-3 max-w-4xl mx-auto">
              
              {/* Search and Filters Bar */}
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <div className="relative w-full flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search holiday name, month, or festival..."
                    className="w-full pl-8 pr-3 py-1.5 sm:py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex items-center gap-1 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 text-[10px] sm:text-xs">
                  {(['ALL', 'UPCOMING', 'GAZETTED', 'CLOSED'] as HolidayFilterTab[]).map(tab => (
                    <button
                      key={tab}
                      onClick={() => setActiveListTab(tab)}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        activeListTab === tab
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Holiday Cards List */}
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {filteredListHolidays.map((holiday) => {
                  const isPast = holiday.date < todayStr;
                  const isToday = holiday.date === todayStr;

                  return (
                    <div
                      key={holiday.id}
                      onClick={() => {
                        setSelectedDateStr(holiday.date);
                        const [y, m] = holiday.date.split('-').map(Number);
                        setCurrentYear(y);
                        setCurrentMonth(m - 1);
                        setViewMode('CALENDAR');
                      }}
                      className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                        isToday
                          ? 'bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500'
                          : isPast
                          ? 'bg-slate-950/50 border-slate-900 opacity-60 hover:opacity-100 hover:border-slate-700'
                          : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:bg-slate-800/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-base sm:text-lg shrink-0">
                          {holiday.symbol || '🎉'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                              {holiday.name}
                            </h4>
                            <span className="text-[9px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                              {formatHolidayDisplayDate(holiday.date)}
                            </span>
                            {isToday && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500 text-slate-950 animate-pulse">
                                TODAY
                              </span>
                            )}
                          </div>
                          {holiday.description && (
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              {holiday.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <span className="text-[10px] sm:text-xs font-mono text-emerald-400 font-semibold shrink-0">
                        View →
                      </span>
                    </div>
                  );
                })}
              </div>

            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-3 sm:px-5 py-2.5 sm:py-3 border-t border-slate-800 flex items-center justify-between bg-slate-900/95 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
            <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Official University Academic Calendar</span>
          </div>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer shrink-0"
          >
            Close Calendar
          </button>
        </div>

      </div>
    </div>
  );
};
