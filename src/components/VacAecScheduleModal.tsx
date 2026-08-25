import React, { useState } from 'react';
import { 
  X, BookOpen, MapPin, Clock, Search, 
  Sparkles, Layers, CheckCircle2, ShieldCheck,
  Building2, Users, FileText
} from 'lucide-react';
import { SECTION_ALLOTMENTS, VAC_COURSES, AEC_COURSES, SectionAllotment } from '../data/timetableData';

interface VacAecScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  userSection?: string;
  onSelectSection?: (section: string) => void;
}

export const VacAecScheduleModal: React.FC<VacAecScheduleModalProps> = ({
  isOpen,
  onClose,
  userSection,
  onSelectSection
}) => {
  const [activeTab, setActiveTab] = useState<'allotments' | 'vac_catalog' | 'aec_catalog'>('allotments');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGroup, setSelectedGroup] = useState<'ALL' | 'Group 1' | 'Group 2'>('ALL');

  if (!isOpen) return null;

  const sectionEntries = Object.values(SECTION_ALLOTMENTS);

  const filteredSections = sectionEntries.filter(item => {
    const matchesSearch = 
      item.section.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.vacMonWed.room.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.aecEnglish.room.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.vacMonWed.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.vacThuSat.name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesGroup = selectedGroup === 'ALL' || item.group === selectedGroup;

    return matchesSearch && matchesGroup;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Official VAC & AEC Course Schedule</h2>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  Semester 1 Master Notice
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Section-wise room allotments & subject timings for Environmental Science, Health & Wellness, Understanding India, DTS, and English Communication
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection Bar */}
        <div className="px-5 py-3 border-b border-slate-800 bg-slate-950/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('allotments')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'allotments'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Section Allotments (A–M)
            </button>
            <button
              onClick={() => setActiveTab('vac_catalog')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'vac_catalog'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              4 VAC Subjects Details
            </button>
            <button
              onClick={() => setActiveTab('aec_catalog')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'aec_catalog'
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              AEC (English ENL122A)
            </button>
          </div>

          {activeTab === 'allotments' && (
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search section, room (e.g. R-2, R-37, R-CA), or subject..."
                  className="w-full pl-9 pr-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <select
                value={selectedGroup}
                onChange={(e) => setSelectedGroup(e.target.value as any)}
                className="px-2.5 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                <option value="ALL">All Sections (A–M)</option>
                <option value="Group 1">Group 1 (Sec A–F: ESE & H&W)</option>
                <option value="Group 2">Group 2 (Sec G–M: UIN & DTSO)</option>
              </select>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          
          {/* TAB 1: SECTION ALLOTMENT TABLE */}
          {activeTab === 'allotments' && (
            <div className="space-y-4">
              
              {/* Informational Guidance Alert */}
              <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-slate-300">
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Your allotted section is <strong>{userSection || 'Section A'}</strong>. Look below for your exact Room Number and Days.
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">13 Sections Allotted (A to M)</span>
              </div>

              {/* Table / Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredSections.map(allot => {
                  const isUserSec = userSection && (
                    allot.section.toLowerCase() === userSection.toLowerCase() ||
                    userSection.toLowerCase().includes(allot.section.toLowerCase())
                  );

                  return (
                    <div 
                      key={allot.section}
                      className={`p-4 rounded-xl border transition-all ${
                        isUserSec 
                          ? 'bg-emerald-950/20 border-emerald-500/50 shadow-md ring-1 ring-emerald-500/30' 
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {/* Section Card Header */}
                      <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80 mb-3">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                            isUserSec ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-200'
                          }`}>
                            {allot.section}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-400">
                            {allot.group === 'Group 1' ? 'ESE & HWO Track' : 'UIN & DTSO Track'}
                          </span>
                        </div>

                        {isUserSec ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" /> Your Section
                          </span>
                        ) : onSelectSection ? (
                          <button
                            type="button"
                            onClick={() => onSelectSection(allot.section)}
                            className="text-[11px] font-semibold text-slate-400 hover:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Set as My Section
                          </button>
                        ) : null}
                      </div>

                      {/* 2:00–2:40 PM VAC Slot */}
                      <div className="space-y-2 text-xs">
                        <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800/70">
                          <div className="flex items-center justify-between text-[11px] text-emerald-400 font-bold mb-1">
                            <span>VAC (2:00 PM – 2:40 PM) • Period VIII</span>
                            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-300 rounded border border-emerald-500/20 font-mono">
                              Room: {allot.vacMonWed.room}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1.5 text-[11px] text-slate-300">
                            <div>
                              <span className="text-slate-400 block text-[10px]">Monday – Wednesday:</span>
                              <span className="font-semibold text-white">{allot.vacMonWed.name}</span>
                              <span className="text-slate-400 font-mono text-[10px] ml-1">({allot.vacMonWed.code})</span>
                            </div>
                            <div>
                              <span className="text-slate-400 block text-[10px]">Thursday – Saturday:</span>
                              <span className="font-semibold text-white">{allot.vacThuSat.name}</span>
                              <span className="text-slate-400 font-mono text-[10px] ml-1">({allot.vacThuSat.code})</span>
                            </div>
                          </div>
                        </div>

                        {/* 2:40–3:20 PM AEC Slot */}
                        <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800/70">
                          <div className="flex items-center justify-between text-[11px] text-blue-400 font-bold mb-1">
                            <span>AEC English (2:40 PM – 3:20 PM) • {allot.aecEnglish.days}</span>
                            <span className="px-2 py-0.5 bg-blue-500/10 text-blue-300 rounded border border-blue-500/20 font-mono">
                              Room: {allot.aecEnglish.room}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-300 mt-1">
                            <span className="font-semibold text-white">{allot.aecEnglish.name}</span>
                            <span className="text-slate-400 font-mono text-[10px] ml-1">({allot.aecEnglish.code})</span>
                            <span className="text-slate-400 text-[10px] block mt-0.5">
                              {allot.aecEnglish.days === 'Monday-Wednesday' ? 'Scheduled Mon, Tue, Wed' : 'Scheduled Thu, Fri, Sat'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: VAC CATALOG */}
          {activeTab === 'vac_catalog' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-950/20 border border-emerald-500/30 rounded-xl">
                <h3 className="text-sm font-bold text-white">4 Official Value Added Courses (VAC)</h3>
                <p className="text-xs text-slate-300 mt-1">
                  VAC classes run every day from <strong>2:00 PM to 2:40 PM (Period VIII)</strong>. Depending on your candidate group and section, 2 subjects are taught on Monday–Wednesday and 2 on Thursday–Saturday.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {VAC_COURSES.map(vac => (
                  <div key={vac.code} className="bg-slate-950 border border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                          {vac.code}
                        </span>
                        <h4 className="text-base font-bold text-white mt-1.5">{vac.name}</h4>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs text-slate-300 border-t border-slate-800/80 pt-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Class Days:</span>
                        <span className="font-semibold text-emerald-300">{vac.days}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Class Timing:</span>
                        <span className="font-mono text-white">{vac.timing}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Target Group:</span>
                        <span className="font-medium text-slate-300">{vac.group}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: AEC CATALOG */}
          {activeTab === 'aec_catalog' && (
            <div className="space-y-4">
              <div className="p-4 bg-blue-950/20 border border-blue-500/30 rounded-xl">
                <h3 className="text-sm font-bold text-white">Ability Enhancement Course (AEC)</h3>
                <p className="text-xs text-slate-300 mt-1">
                  The official Ability Enhancement Course is <strong>English Communication Skills (ENL122A)</strong>, held from <strong>2:40 PM to 3:20 PM</strong>.
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-3 max-w-xl">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    ENL122A
                  </span>
                  <h4 className="text-base font-bold text-white">English Communication Skills</h4>
                </div>

                <div className="space-y-2 text-xs text-slate-300 border-t border-slate-800 pt-3">
                  <div className="p-2.5 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white block">Sections A to F (Group 1):</span>
                    <span className="text-slate-300">Classes on <strong>Monday, Tuesday, Wednesday</strong> (2:40 PM – 3:20 PM) in Rooms R-2, R-3, R-4, R-5, R-7, R-8</span>
                  </div>
                  <div className="p-2.5 bg-slate-900 rounded-lg">
                    <span className="font-bold text-white block">Sections G to M (Group 2):</span>
                    <span className="text-slate-300">Classes on <strong>Thursday, Friday, Saturday</strong> (2:40 PM – 3:20 PM) in Rooms R-2, R-3, R-4, R-5, R-7, R-8, R-9</span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Official Timetable Scheme • Semester 1 FYUP / NEP
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-xl transition-colors cursor-pointer"
          >
            Close Notice
          </button>
        </div>

      </div>
    </div>
  );
};
