import React, { useState } from 'react';
import { 
  Clock, Calendar, BookOpen, MapPin, 
  Sparkles, CheckCircle2, AlertCircle, ChevronRight,
  ExternalLink, Layers, ShieldCheck, Flame, QrCode, Building2
} from 'lucide-react';
import { UserProfile, CollegeHoliday } from '../types';
import { getStudentDailySchedule, getSectionAllotment, MASTER_SLOT_DEFINITIONS } from '../data/timetableData';

interface TimetableScheduleCardProps {
  userProfile?: UserProfile | null;
  holidays?: CollegeHoliday[];
  todayHoliday?: CollegeHoliday | null;
  onOpenHolidaysModal?: () => void;
  onOpenVacAecModal: () => void;
  onOpenQRScanner: () => void;
}

const DAYS_OF_WEEK = [
  { index: 1, short: 'Mon', full: 'Monday', group: 'Mon-Wed' },
  { index: 2, short: 'Tue', full: 'Tuesday', group: 'Mon-Wed' },
  { index: 3, short: 'Wed', full: 'Wednesday', group: 'Mon-Wed' },
  { index: 4, short: 'Thu', full: 'Thursday', group: 'Thu-Sat' },
  { index: 5, short: 'Fri', full: 'Friday', group: 'Thu-Sat' },
  { index: 6, short: 'Sat', full: 'Saturday', group: 'Thu-Sat' },
];

export const TimetableScheduleCard: React.FC<TimetableScheduleCardProps> = ({
  userProfile,
  holidays = [],
  todayHoliday = null,
  onOpenHolidaysModal,
  onOpenVacAecModal,
  onOpenQRScanner
}) => {
  // Determine current day of week (Monday = 1, Saturday = 6)
  const currentDayIndex = new Date().getDay(); // 0 is Sunday, 1 is Monday...
  const initialDayIndex = currentDayIndex === 0 ? 1 : currentDayIndex; // Default to Monday if today is Sunday
  
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(initialDayIndex);

  const selectedDayObj = DAYS_OF_WEEK.find(d => d.index === selectedDayIndex) || DAYS_OF_WEEK[0];
  const isToday = currentDayIndex === selectedDayIndex;

  const scheduleSlots = getStudentDailySchedule(selectedDayIndex, userProfile);
  const sectionInfo = getSectionAllotment(userProfile?.section);

  const activeSlot = scheduleSlots.find(s => s.isLiveNow);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                Daily Academic Timetable & Lecture Slots
              </h2>
              <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                {sectionInfo.section} • {sectionInfo.group}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              10:00 AM – 3:20 PM Scheduled Periods (MDC, Skill, Minor, Major, Practicals, VAC & AEC)
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {onOpenHolidaysModal && (
            <button
              onClick={onOpenHolidaysModal}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 hover:text-white rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
            >
              <Building2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Holidays ({holidays.length})</span>
            </button>
          )}

          <button
            onClick={onOpenVacAecModal}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-emerald-400 hover:text-emerald-300 rounded-xl flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>VAC & AEC Rooms</span>
            <ExternalLink className="w-3 h-3 opacity-70" />
          </button>
        </div>
      </div>

      {/* Days Switcher Tabs (Mon to Sat) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {DAYS_OF_WEEK.map((day) => {
          const isSelected = day.index === selectedDayIndex;
          const isTodayDay = day.index === currentDayIndex;

          return (
            <button
              key={day.index}
              onClick={() => setSelectedDayIndex(day.index)}
              className={`flex-1 min-w-[76px] sm:min-w-[90px] py-2.5 px-3 rounded-xl border text-center transition-all cursor-pointer relative ${
                isSelected
                  ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-md'
                  : 'bg-slate-950/70 border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {isTodayDay && (
                <span className="absolute -top-1.5 right-2 px-1.5 py-0.2 bg-emerald-500 text-[9px] font-bold uppercase rounded-full text-slate-950">
                  Today
                </span>
              )}
              <span className="block text-xs font-bold">{day.short}</span>
              <span className="block text-[10px] text-slate-400 font-medium">{day.group}</span>
            </button>
          );
        })}
      </div>

      {/* Holiday Alert for Today if Institute is Off */}
      {isToday && todayHoliday && todayHoliday.isCollegeClosed && (
        <div className="p-3 sm:p-4 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/50 rounded-xl flex items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xl sm:text-2xl shrink-0">{todayHoliday.symbol || '🎉'}</span>
            <div className="min-w-0">
              <span className="font-bold text-white text-xs sm:text-sm block truncate">
                Institute Closed Today: {todayHoliday.name}
              </span>
              <span className="text-slate-300 text-[10px] sm:text-[11px] line-clamp-1">
                {todayHoliday.description || 'Classes are suspended for the holiday.'}
              </span>
            </div>
          </div>

          {onOpenHolidaysModal && (
            <button
              onClick={onOpenHolidaysModal}
              className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] sm:text-xs rounded-lg transition-colors cursor-pointer shrink-0"
            >
              Calendar
            </button>
          )}
        </div>
      )}

      {/* Currently Active Live Slot Alert Banner (if not closed) */}
      {isToday && !todayHoliday?.isCollegeClosed && activeSlot && (
        <div className="p-4 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/50 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg ring-1 ring-emerald-500/20">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center animate-pulse">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-full">
                  Live Period Right Now
                </span>
                <span className="text-xs text-emerald-400 font-mono font-bold">
                  {activeSlot.startTime} – {activeSlot.endTime}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-bold text-white mt-1">
                {activeSlot.subjectName} {activeSlot.subjectCode ? `(${activeSlot.subjectCode})` : ''}
              </h3>
              <p className="text-xs text-slate-300">
                Assigned Room: <strong className="text-emerald-400 font-mono">{activeSlot.room}</strong> • {activeSlot.periodLabel}
              </p>
            </div>
          </div>

          <button
            onClick={onOpenQRScanner}
            className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            <QrCode className="w-4 h-4" />
            <span>Mark Attendance</span>
          </button>
        </div>
      )}

      {/* Timetable Slots Grid (6 Structured College Periods) */}
      <div className="space-y-3">
        {scheduleSlots.map((slot) => {
          const isSlotLive = isToday && slot.isLiveNow;
          const isSlotCompleted = isToday && slot.status === 'completed';

          return (
            <div
              key={slot.slotNumber}
              className={`p-3.5 sm:p-4 rounded-xl border transition-all ${
                isSlotLive
                  ? 'bg-emerald-950/20 border-emerald-500/50 shadow-md ring-1 ring-emerald-500/30'
                  : isSlotCompleted
                    ? 'bg-slate-950/40 border-slate-800/60 opacity-80'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                
                {/* Left: Period # and Time */}
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0 ${
                    isSlotLive 
                      ? 'bg-emerald-500 text-slate-950 font-extrabold' 
                      : 'bg-slate-900 border border-slate-800 text-slate-300 font-bold'
                  }`}>
                    <span className="text-[10px] uppercase leading-none">Slot</span>
                    <span className="text-sm leading-none mt-0.5">{slot.slotNumber}</span>
                  </div>

                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold text-white">
                        {slot.startTime} – {slot.endTime}
                      </span>
                      
                      {/* Slot Type Tag */}
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                        slot.slotType === 'MDC' || slot.slotType === 'Skill'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : slot.slotType === 'Major'
                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                            : slot.slotType === 'Minor'
                              ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30'
                              : slot.slotType === 'Practical'
                                ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                                : slot.slotType === 'VAC'
                                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                  : 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                      }`}>
                        {slot.slotType === 'MDC' || slot.slotType === 'Skill'
                          ? (selectedDayIndex <= 3 ? 'MDC (Mon-Wed)' : 'Skill / SEC (Thu-Sat)')
                          : slot.slotType}
                      </span>

                      {/* Live Badge */}
                      {isSlotLive && (
                        <span className="text-[10px] font-bold uppercase bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-full animate-pulse">
                          Live Now
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-white mt-1">
                      {slot.subjectName} {slot.subjectCode ? <span className="text-emerald-400 font-mono">({slot.subjectCode})</span> : ''}
                    </h3>
                    <p className="text-xs text-slate-400">{slot.topic}</p>
                  </div>
                </div>

                {/* Right: Room Number & Timing Note */}
                <div className="flex items-center sm:flex-col sm:items-end justify-between gap-1 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Room: <strong className="text-white font-mono">{slot.room}</strong></span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {slot.periodLabel}
                  </span>
                </div>

              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Notes Explaining Schedule Structure */}
      <div className="p-3.5 bg-slate-950/80 border border-slate-800/80 rounded-xl space-y-1.5 text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5 text-slate-300 font-semibold">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>College Academic Schedule Rules:</span>
        </div>
        <ul className="list-disc list-inside space-y-1 pl-1 text-slate-400">
          <li><strong>10:00–10:40 AM</strong>: MDC is taught on Mon, Tue, Wed; Skill / SEC is taught on Thu, Fri, Sat.</li>
          <li><strong>10:40–12:00 PM</strong>: Minor (10:40–11:20) and Major (11:20–12:00) theory lectures daily.</li>
          <li><strong>12:00–02:00 PM</strong>: Practical slots & laboratories.</li>
          <li><strong>02:00–02:40 PM (Period VIII VAC)</strong>: 4 Value Added subjects (Environmental Science & Health/Wellness for Sec A–F; Understanding India & DTS for Sec G–M).</li>
          <li><strong>02:40–03:20 PM (Period IX AEC)</strong>: English Communication Skills (ENL122A) for Sec A–F (Mon–Wed) and Sec G–M (Thu–Sat).</li>
        </ul>
      </div>

    </div>
  );
};
