import React, { useState, useRef } from 'react';
import { 
  User, ShieldCheck, Mail, Phone, School, Smartphone, 
  Calendar, KeyRound, AlertCircle, CheckCircle2, Lock, Save, RefreshCw,
  Camera, Upload, BookOpen, Layers, Award, Sparkles, Hash, FileCheck
} from 'lucide-react';
import { doc, updateDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { UserProfile } from '../types';
import { getDeviceDescription } from '../utils/device';
import { compressImage } from '../utils/imageCompressor';

interface ProfileViewProps {
  userProfile: UserProfile;
  onProfileUpdated: (updated: UserProfile) => void;
}

const AVATARS = [
  '🎓', '📚', '🏛️', '🔬', '💻', '📐', '📝', '🎨', '🧪', '🌐', '📊', '⚡'
];

const SEMESTERS = [
  'Semester 1', 'Semester 2', 'Semester 3', 'Semester 4',
  'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'
];

const SECTIONS = [
  'Section A', 'Section B', 'Section C', 'Section D',
  'Section E', 'Section F', 'Section G', 'Section H',
  'Section I', 'Section J', 'Section K', 'Section L', 'Section M'
];

const VAC_OPTIONS = [
  { code: 'ESE122V', name: 'Environmental Science (ESE122V)', days: 'Mon-Wed (Group 1)' },
  { code: 'HWO122V', name: 'Health And Wellness (HWO122V)', days: 'Thu-Sat (Group 1)' },
  { code: 'UIN122V', name: 'Understanding India (UIN122V)', days: 'Mon-Wed (Group 2)' },
  { code: 'DTSO122V', name: 'Digital Technological Solutions (DTSO122V)', days: 'Thu-Sat (Group 2)' },
];

const AEC_OPTIONS = [
  { code: 'ENL122A', name: 'English Communication Skills (ENL122A)', timing: '2:40–3:20 PM' }
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  userProfile,
  onProfileUpdated
}) => {
  // Personal Info State
  const [fullName, setFullName] = useState<string>(userProfile.fullName || '');
  const [phone, setPhone] = useState<string>(userProfile.phone || '');
  const [rollNumber, setRollNumber] = useState<string>(userProfile.rollNumber || userProfile.institutionalId || '');
  const [photoUrl, setPhotoUrl] = useState<string>(userProfile.photoUrl || '');
  const [selectedAvatar, setSelectedAvatar] = useState<string>(userProfile.avatarUrl || '🎓');
  
  // Academic & NEP Curriculum Structure
  const [course, setCourse] = useState<string>(userProfile.course || 'Undergraduate Programme (FYUP)');
  const [department, setDepartment] = useState<string>(userProfile.department || 'Academic Department');
  const [semester, setSemester] = useState<string>(userProfile.semester || 'Semester 1');
  const [section, setSection] = useState<string>(userProfile.section || 'Section A');
  
  // NEP Subjects: Major, Minor, MDC, Skills (SEC), VAC I, VAC II, AEC
  const [major, setMajor] = useState<string>(userProfile.major || '');
  const [minor, setMinor] = useState<string>(userProfile.minor || '');
  const [mdc, setMdc] = useState<string>(userProfile.mdc || '');
  const [skills, setSkills] = useState<string>(userProfile.skills || '');
  const [vac1, setVac1] = useState<string>(userProfile.vac1 || '');
  const [vac2, setVac2] = useState<string>(userProfile.vac2 || '');
  const [aec, setAec] = useState<string>(userProfile.aec || '');

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [compressionNotice, setCompressionNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Handle local image upload with automatic client-side compression
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    setSaveError(null);
    setCompressionNotice(null);

    try {
      // Automatically compress any image (even high-res photos > 10MB)
      const result = await compressImage(file, 800, 800, 0.82);
      setPhotoUrl(result.dataUrl);

      if (result.originalSizeKB > result.compressedSizeKB) {
        const origStr = result.originalSizeKB > 1024 
          ? `${(result.originalSizeKB / 1024).toFixed(1)} MB`
          : `${result.originalSizeKB} KB`;
        const compStr = `${result.compressedSizeKB} KB`;
        setCompressionNotice(`Image compressed from ${origStr} down to ${compStr} (${result.width}x${result.height}px)`);
      } else {
        setCompressionNotice(`Image optimized (${result.compressedSizeKB} KB)`);
      }
    } catch (err: any) {
      console.error('Image compression failed:', err);
      setSaveError(err?.message || 'Failed to compress image. Please try selecting a standard image file.');
    } finally {
      setIsCompressing(false);
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError(null);

    try {
      const nowIso = new Date().toISOString();
      const studentRef = doc(db, 'students', userProfile.id);
      const userRef = doc(db, 'users', userProfile.id);
      
      const updatedFields = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        rollNumber: rollNumber.trim(),
        institutionalId: rollNumber.trim(),
        photoUrl: photoUrl.trim(),
        avatarUrl: selectedAvatar,
        course: course.trim(),
        department: department.trim(),
        semester: semester,
        section: section.trim(),
        major: major.trim(),
        minor: minor.trim(),
        mdc: mdc.trim(),
        skills: skills.trim(),
        vac1: vac1.trim(),
        vac2: vac2.trim(),
        aec: aec.trim(),
        lastActivity: nowIso,
        updatedAt: nowIso
      };

      await updateDoc(studentRef, updatedFields).catch(async () => {
        await setDoc(studentRef, { ...userProfile, ...updatedFields }, { merge: true });
      });

      await setDoc(userRef, { ...userProfile, ...updatedFields }, { merge: true }).catch(() => {});

      const updated: UserProfile = {
        ...userProfile,
        ...updatedFields
      };

      onProfileUpdated(updated);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 4000);
    } catch (err: any) {
      console.error('Update profile error:', err);
      setSaveError(err?.message || 'Failed to save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      
      {/* Title Header */}
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Student Profile & Academic Courses</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Manage your curriculum courses (Major, Minor, MDC, SEC, VAC, AEC), personal details, and profile photo
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Left Column: Photo, Avatar & Identity Badges */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col items-center text-center space-y-4">
            
            {/* Profile Photo / Avatar View */}
            <div className="relative group">
              {photoUrl ? (
                <img 
                  src={photoUrl} 
                  alt={fullName}
                  referrerPolicy="no-referrer"
                  className="w-28 h-28 rounded-2xl object-cover border-2 border-emerald-500/50 shadow-md"
                />
              ) : (
                <div className="w-28 h-28 rounded-2xl bg-emerald-950/60 border-2 border-emerald-500/40 flex items-center justify-center text-5xl shadow-inner">
                  {selectedAvatar}
                </div>
              )}

              {/* Uploading/Compressing Spinner Overlay */}
              {isCompressing ? (
                <div className="absolute inset-0 bg-slate-950/80 rounded-2xl flex flex-col items-center justify-center text-xs text-emerald-400 gap-1.5 p-2">
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span className="text-[11px] font-semibold">Compressing...</span>
                </div>
              ) : (
                /* Upload Photo Overlay Button */
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex flex-col items-center justify-center text-xs text-white cursor-pointer"
                  title="Change photo"
                >
                  <Camera className="w-5 h-5 mb-1 text-emerald-400" />
                  <span>Upload Photo</span>
                </button>
              )}
            </div>

            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handlePhotoUpload} 
              accept="image/*" 
              className="hidden" 
            />

            <div className="flex flex-col items-center gap-2 w-full">
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isCompressing}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700 disabled:opacity-50"
                >
                  {isCompressing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  ) : (
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                  <span>{isCompressing ? 'Compressing...' : photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                </button>

                {photoUrl && !isCompressing && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoUrl('');
                      setCompressionNotice(null);
                    }}
                    className="px-2.5 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs rounded-xl transition-colors cursor-pointer border border-rose-800/40"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Compression notice */}
              {compressionNotice && (
                <div className="px-2.5 py-1 bg-emerald-950/80 border border-emerald-500/30 rounded-lg text-[11px] text-emerald-300 flex items-center gap-1.5 mt-1">
                  <FileCheck className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                  <span>{compressionNotice}</span>
                </div>
              )}
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">{fullName || userProfile.fullName}</h2>
              <p className="text-xs font-mono text-emerald-400 mt-0.5">@{userProfile.username}</p>
            </div>

            {/* Academic Badge */}
            <div className="w-full bg-slate-950/80 rounded-xl p-3 border border-slate-800 text-xs space-y-1.5 text-left">
              <div className="flex justify-between">
                <span className="text-slate-400">Institutional ID:</span>
                <span className="font-mono font-bold text-slate-200">{rollNumber || userProfile.studentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Current Semester:</span>
                <span className="text-emerald-400 font-semibold">{semester}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Status:</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" /> Active
                </span>
              </div>
            </div>

            {/* Avatar Selector */}
            <div className="w-full pt-2 border-t border-slate-800">
              <label className="block text-[11px] font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                Select Emoji Avatar
              </label>
              <div className="flex flex-wrap justify-center gap-1.5">
                {AVATARS.map(avatar => (
                  <button
                    key={avatar}
                    type="button"
                    onClick={() => {
                      setSelectedAvatar(avatar);
                      setPhotoUrl('');
                    }}
                    className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center transition-all ${
                      selectedAvatar === avatar && !photoUrl
                        ? 'bg-emerald-600 scale-110 shadow-sm ring-1 ring-emerald-400'
                        : 'bg-slate-800 hover:bg-slate-700'
                    }`}
                  >
                    {avatar}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: Personal & Academic Courses Form (Span 2) */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Personal Details */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
                <User className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Student Personal Information</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Roll / Institutional ID</label>
                  <input
                    type="text"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                    placeholder="e.g. ROLL-2024-001"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Student Mobile Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Registered Email</label>
                  <input
                    type="email"
                    value={userProfile.email}
                    disabled
                    className="w-full px-3.5 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-xs text-slate-400 font-mono cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Academic Curriculum & Courses (NEP / CBCS Structure) */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">Curriculum Courses & Papers</h3>
                </div>
                <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                  NEP Framework
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                
                {/* Semester Selector */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Current Semester</label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {SEMESTERS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Class Section */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Class Section</label>
                  <select
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {SECTIONS.map(sec => (
                      <option key={sec} value={sec}>{sec}</option>
                    ))}
                  </select>
                </div>

                {/* Major Subject (11:20–12:00 PM) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-300">
                      Major Subject
                    </label>
                    <span className="text-[10px] text-indigo-400 font-medium">11:20 – 12:00 PM</span>
                  </div>
                  <input
                    type="text"
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    placeholder="e.g. Information Technology / Physics"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Minor Subject (10:40–11:20 AM) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-300">
                      Minor Subject
                    </label>
                    <span className="text-[10px] text-cyan-400 font-medium">10:40 – 11:20 AM</span>
                  </div>
                  <input
                    type="text"
                    value={minor}
                    onChange={(e) => setMinor(e.target.value)}
                    placeholder="e.g. Geology / Mathematics"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Multidisciplinary Course (MDC) (10:00–10:40 AM Mon-Wed) */}
                <div className="sm:col-span-2 p-3.5 bg-emerald-950/20 border border-emerald-500/30 rounded-xl">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-emerald-300 text-xs">
                      Multidisciplinary Course (MDC)
                    </label>
                    <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      Mon, Tue, Wed • 10:00 – 10:40 AM
                    </span>
                  </div>
                  <input
                    type="text"
                    value={mdc}
                    onChange={(e) => setMdc(e.target.value)}
                    placeholder="e.g. English / Chemistry / Introductory Economics"
                    className="w-full px-3.5 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white focus:outline-none focus:border-emerald-500 mt-1"
                  />
                </div>

                {/* Skills (SEC - Skill Enhancement Course) (10:00–10:40 AM Thu-Sat) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-300">
                      Skills / SEC (Skill Enhancement)
                    </label>
                    <span className="text-[10px] text-emerald-400 font-medium">Thu, Fri, Sat (10:00–10:40)</span>
                  </div>
                  <input
                    type="text"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="e.g. HTML & Web Design / Data Analysis"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* AEC (Ability Enhancement Course) (2:40–3:20 PM) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-300">
                      AEC (English ENL122A)
                    </label>
                    <span className="text-[10px] text-blue-400 font-medium">2:40 – 3:20 PM</span>
                  </div>
                  <input
                    type="text"
                    value={aec}
                    onChange={(e) => setAec(e.target.value)}
                    placeholder="English Communication Skills (ENL122A)"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <div className="mt-1 flex gap-1">
                    <button
                      type="button"
                      onClick={() => setAec('English Communication Skills (ENL122A)')}
                      className="text-[10px] text-blue-400 hover:text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20 cursor-pointer"
                    >
                      Set Official ENL122A
                    </button>
                  </div>
                </div>

                {/* VAC I (Value Addition Course I) (2:00–2:40 PM) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-300">
                      VAC I (2:00 – 2:40 PM)
                    </label>
                    <span className="text-[10px] text-amber-400 font-medium">Period VIII</span>
                  </div>
                  <input
                    type="text"
                    value={vac1}
                    onChange={(e) => setVac1(e.target.value)}
                    placeholder="e.g. Environmental Science (ESE122V)"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {VAC_OPTIONS.slice(0, 2).map(opt => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setVac1(opt.name)}
                        className="text-[10px] text-slate-300 hover:text-emerald-400 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded border border-slate-700 cursor-pointer"
                      >
                        {opt.code}
                      </button>
                    ))}
                  </div>
                </div>

                {/* VAC II (Value Addition Course II) (2:00–2:40 PM) */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-slate-300">
                      VAC II (2:00 – 2:40 PM)
                    </label>
                    <span className="text-[10px] text-amber-400 font-medium">Period VIII</span>
                  </div>
                  <input
                    type="text"
                    value={vac2}
                    onChange={(e) => setVac2(e.target.value)}
                    placeholder="e.g. Health And Wellness (HWO122V)"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {VAC_OPTIONS.slice(2).map(opt => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setVac2(opt.name)}
                        className="text-[10px] text-slate-300 hover:text-emerald-400 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded border border-slate-700 cursor-pointer"
                      >
                        {opt.code}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Course Program & Department */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Course Program</label>
                  <input
                    type="text"
                    value={course}
                    onChange={(e) => setCourse(e.target.value)}
                    placeholder="e.g. 4-Year Undergraduate Programme"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Department</label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Faculty of Sciences"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

              </div>
            </div>

            {/* Hardware Device Binding Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">Authorized Hardware Device Binding</h3>
                </div>
                <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full text-[11px] font-bold">
                  1 Device Bound
                </span>
              </div>

              <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-2">
                <div className="flex justify-between items-center text-slate-400">
                  <span>Bound Hardware:</span>
                  <span className="font-medium text-slate-200">
                    {typeof userProfile.deviceInfo === 'string' ? userProfile.deviceInfo : getDeviceDescription()}
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span>Cryptographic Device ID:</span>
                  <code className="text-emerald-400 font-mono text-[11px] bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {userProfile.boundDeviceId ? `${userProfile.boundDeviceId.slice(0, 22)}...` : 'Device Bound'}
                  </code>
                </div>
              </div>

              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-[11px] text-slate-400 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  To ensure authentic student attendance, this account is bound to your physical hardware device.
                </span>
              </div>
            </div>

            {/* Notifications & Submit */}
            {saveSuccess && (
              <div className="p-3 bg-emerald-950/60 border border-emerald-600 text-emerald-300 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Profile, courses, and photo updated successfully in Firestore!</span>
              </div>
            )}

            {saveError && (
              <div className="p-3 bg-rose-950/60 border border-rose-600 text-rose-300 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                id="save-profile-btn"
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold rounded-xl flex items-center gap-2 transition-all shadow-lg hover:shadow-emerald-500/20 disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Save Profile Changes</span>
              </button>
            </div>

          </div>

        </div>

      </form>

    </div>
  );
};
