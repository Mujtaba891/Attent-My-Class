import React, { useState, useRef } from 'react';
import { 
  User, ShieldCheck, Mail, Phone, School, Smartphone, 
  Calendar, KeyRound, AlertCircle, CheckCircle2, Lock, Save, RefreshCw,
  Camera, Upload, BookOpen, Layers, Award, Sparkles, Hash, FileCheck,
  Edit3, BookMarked, Check, X, Clock, GraduationCap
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
  { code: 'ESE122V', name: 'Environmental Science (ESE122V)', days: 'Mon-Wed' },
  { code: 'HWO122V', name: 'Health And Wellness (HWO122V)', days: 'Thu-Sat' },
  { code: 'UIN122V', name: 'Understanding India (UIN122V)', days: 'Mon-Wed' },
  { code: 'DTSO122V', name: 'Digital Technological Solutions (DTSO122V)', days: 'Thu-Sat' },
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  userProfile,
  onProfileUpdated
}) => {
  // Modal states
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState<boolean>(false);
  const [isEditCoursesModalOpen, setIsEditCoursesModalOpen] = useState<boolean>(false);

  // Edit Profile Form State
  const [editFullName, setEditFullName] = useState<string>(userProfile.fullName || '');
  const [editPhone, setEditPhone] = useState<string>(userProfile.phone || '');
  const [editRollNumber, setEditRollNumber] = useState<string>(userProfile.rollNumber || userProfile.institutionalId || '');
  const [editPhotoUrl, setEditPhotoUrl] = useState<string>(userProfile.photoUrl || '');
  const [editAvatar, setEditAvatar] = useState<string>(userProfile.avatarUrl || '🎓');
  
  // Edit Courses Form State
  const [editCourse, setEditCourse] = useState<string>(userProfile.course || 'Undergraduate Programme (FYUP)');
  const [editDepartment, setEditDepartment] = useState<string>(userProfile.department || 'Academic Department');
  const [editSemester, setEditSemester] = useState<string>(userProfile.semester || 'Semester 1');
  const [editSection, setEditSection] = useState<string>(userProfile.section || 'Section A');
  const [editMajor, setEditMajor] = useState<string>(userProfile.major || '');
  const [editMinor, setEditMinor] = useState<string>(userProfile.minor || '');
  const [editMdc, setEditMdc] = useState<string>(userProfile.mdc || 'Geology');
  const [editSkills, setEditSkills] = useState<string>(userProfile.skills || '');
  const [editVac1, setEditVac1] = useState<string>(userProfile.vac1 || '');
  const [editVac2, setEditVac2] = useState<string>(userProfile.vac2 || '');
  const [editAec, setEditAec] = useState<string>(userProfile.aec || '');

  // Loading & Alert states
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState<boolean>(false);
  const [compressionNotice, setCompressionNotice] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Handle local image upload with compression
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    setSaveErrorMsg(null);
    setCompressionNotice(null);

    try {
      const result = await compressImage(file, 800, 800, 0.82);
      setEditPhotoUrl(result.dataUrl);

      if (result.originalSizeKB > result.compressedSizeKB) {
        const origStr = result.originalSizeKB > 1024 
          ? `${(result.originalSizeKB / 1024).toFixed(1)} MB`
          : `${result.originalSizeKB} KB`;
        setCompressionNotice(`Image optimized from ${origStr} to ${result.compressedSizeKB} KB`);
      } else {
        setCompressionNotice(`Image ready (${result.compressedSizeKB} KB)`);
      }
    } catch (err: any) {
      console.error('Image compression failed:', err);
      setSaveErrorMsg(err?.message || 'Failed to compress image.');
    } finally {
      setIsCompressing(false);
      if (e.target) e.target.value = '';
    }
  };

  // Open Edit Profile Modal with fresh synced data
  const handleOpenEditProfile = () => {
    setEditFullName(userProfile.fullName || '');
    setEditPhone(userProfile.phone || '');
    setEditRollNumber(userProfile.rollNumber || userProfile.institutionalId || '');
    setEditPhotoUrl(userProfile.photoUrl || '');
    setEditAvatar(userProfile.avatarUrl || '🎓');
    setSaveErrorMsg(null);
    setCompressionNotice(null);
    setIsEditProfileModalOpen(true);
  };

  // Open Edit Courses Modal with fresh synced data
  const handleOpenEditCourses = () => {
    setEditCourse(userProfile.course || 'Undergraduate Programme (FYUP)');
    setEditDepartment(userProfile.department || 'Academic Department');
    setEditSemester(userProfile.semester || 'Semester 1');
    setEditSection(userProfile.section || 'Section A');
    setEditMajor(userProfile.major || '');
    setEditMinor(userProfile.minor || '');
    setEditMdc(userProfile.mdc || 'Geology');
    setEditSkills(userProfile.skills || '');
    setEditVac1(userProfile.vac1 || '');
    setEditVac2(userProfile.vac2 || '');
    setEditAec(userProfile.aec || '');
    setSaveErrorMsg(null);
    setIsEditCoursesModalOpen(true);
  };

  // Save Profile Changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveErrorMsg(null);

    try {
      const nowIso = new Date().toISOString();
      const studentRef = doc(db, 'students', userProfile.id);
      const userRef = doc(db, 'users', userProfile.id);
      
      const updatedFields = {
        fullName: editFullName.trim(),
        phone: editPhone.trim(),
        rollNumber: editRollNumber.trim(),
        institutionalId: editRollNumber.trim(),
        photoUrl: editPhotoUrl.trim(),
        avatarUrl: editAvatar,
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
      setIsEditProfileModalOpen(false);
      setSaveSuccessMsg('Profile updated successfully!');
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error('Update profile error:', err);
      setSaveErrorMsg(err?.message || 'Failed to update profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Save Courses Changes
  const handleSaveCourses = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveErrorMsg(null);

    try {
      const nowIso = new Date().toISOString();
      const studentRef = doc(db, 'students', userProfile.id);
      const userRef = doc(db, 'users', userProfile.id);
      
      const updatedFields = {
        course: editCourse.trim(),
        department: editDepartment.trim(),
        semester: editSemester,
        section: editSection.trim(),
        major: editMajor.trim(),
        minor: editMinor.trim(),
        mdc: editMdc.trim(),
        skills: editSkills.trim(),
        vac1: editVac1.trim(),
        vac2: editVac2.trim(),
        aec: editAec.trim(),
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
      setIsEditCoursesModalOpen(false);
      setSaveSuccessMsg('Academic curriculum & courses updated successfully!');
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error('Update courses error:', err);
      setSaveErrorMsg(err?.message || 'Failed to update courses. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6">
      
      {/* Toast notifications */}
      {saveSuccessMsg && (
        <div className="p-3 bg-emerald-950/70 border border-emerald-500/60 text-emerald-300 text-xs sm:text-sm rounded-xl flex items-center justify-between shadow-lg animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
          <button onClick={() => setSaveSuccessMsg(null)} className="text-emerald-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Hero Student Profile Card */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/40 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4 relative z-10 text-center sm:text-left">
          
          {/* Avatar & Basic Info */}
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="relative group shrink-0">
              {userProfile.photoUrl ? (
                <img 
                  src={userProfile.photoUrl} 
                  alt={userProfile.fullName}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-emerald-500/40 shadow-md" 
                />
              ) : (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-emerald-950/60 border-2 border-emerald-500/40 flex items-center justify-center text-4xl shadow-inner">
                  {userProfile.avatarUrl || '🎓'}
                </div>
              )}
              <button
                type="button"
                onClick={handleOpenEditProfile}
                className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl flex flex-col items-center justify-center text-xs text-white cursor-pointer"
                title="Edit Photo"
              >
                <Camera className="w-4 h-4 text-emerald-400 mb-0.5" />
                <span className="text-[10px]">Change</span>
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 sm:gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
                  {userProfile.fullName}
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full inline-flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Active Student
                </span>
              </div>

              <p className="text-xs font-mono text-slate-400">
                @{userProfile.username} • ID: <strong className="text-slate-200">{userProfile.rollNumber || userProfile.institutionalId || userProfile.studentId}</strong>
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pt-1 text-[11px] text-slate-300">
                <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300">
                  {userProfile.semester || 'Semester 1'}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 font-mono">
                  Sec {userProfile.section?.toUpperCase() || 'A'}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/20 text-blue-300">
                  {userProfile.department || 'Geology Department'}
                </span>
              </div>
            </div>
          </div>

          {/* Edit Profile Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0">
            <button
              id="edit-profile-btn"
              onClick={handleOpenEditProfile}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Edit Profile</span>
            </button>
          </div>

        </div>
      </div>

      {/* Grid: Personal Information & Device Security */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        
        {/* Personal Details Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Student Personal Details</h3>
            </div>
            <button
              onClick={handleOpenEditProfile}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800/80 space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Full Name</span>
              <p className="font-semibold text-slate-100 text-xs sm:text-sm truncate">{userProfile.fullName}</p>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800/80 space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Roll / ID Number</span>
              <p className="font-mono font-bold text-emerald-400 text-xs sm:text-sm truncate">
                {userProfile.rollNumber || userProfile.institutionalId || 'Not Assigned'}
              </p>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800/80 space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Mobile Number</span>
              <p className="font-semibold text-slate-200 text-xs truncate">
                {userProfile.phone || '+91 ••••• •••••'}
              </p>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800/80 space-y-0.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Registered Email</span>
              <p className="font-mono text-slate-300 text-xs truncate" title={userProfile.email}>
                {userProfile.email}
              </p>
            </div>
          </div>
        </div>

        {/* Authorized Device & Security Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3.5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold text-white">Hardware Device Security</h3>
            </div>
            <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-[10px] font-bold">
              1 Device Bound
            </span>
          </div>

          <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800/80 space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-400">
              <span>Bound Hardware:</span>
              <span className="font-semibold text-slate-200 truncate max-w-[200px]">
                {typeof userProfile.deviceInfo === 'string' ? userProfile.deviceInfo : getDeviceDescription()}
              </span>
            </div>
            <div className="flex justify-between items-center text-slate-400">
              <span>Cryptographic Device Token:</span>
              <code className="text-emerald-400 font-mono text-[10px] bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                {userProfile.boundDeviceId ? `${userProfile.boundDeviceId.slice(0, 18)}...` : 'Device Bound'}
              </code>
            </div>
          </div>

          <div className="p-2.5 bg-emerald-950/20 rounded-xl border border-emerald-500/20 text-[11px] text-emerald-300/90 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Attendance marking is cryptographically locked to this physical device.</span>
          </div>
        </div>

      </div>

      {/* Curriculum Courses & Papers Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
        
        {/* Header with Edit Courses Button */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">Curriculum Courses & Papers</h3>
              <p className="text-[11px] text-slate-400">Official NEP / CBCS subject allotment</p>
            </div>
          </div>
          <button
            id="edit-courses-btn"
            onClick={handleOpenEditCourses}
            className="px-3 py-1.5 sm:px-4 sm:py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
            <span>Edit Courses</span>
          </button>
        </div>

        {/* Subjects Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          
          {/* Major Subject */}
          <div className="p-3.5 bg-slate-950/80 border border-indigo-500/30 rounded-xl space-y-1 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-indigo-400 uppercase tracking-wider bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                Major Course
              </span>
              <span className="text-slate-400 font-mono">11:20 – 12:00 PM</span>
            </div>
            <p className="text-sm font-bold text-white pt-1">{userProfile.major || 'Information Technology'}</p>
            <p className="text-[11px] text-slate-400">Core discipline theory & lab papers</p>
          </div>

          {/* Minor Subject */}
          <div className="p-3.5 bg-slate-950/80 border border-cyan-500/30 rounded-xl space-y-1 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-cyan-400 uppercase tracking-wider bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                Minor Course
              </span>
              <span className="text-slate-400 font-mono">10:40 – 11:20 AM</span>
            </div>
            <p className="text-sm font-bold text-white pt-1">{userProfile.minor || 'Applied IT'}</p>
            <p className="text-[11px] text-slate-400">Complementary academic discipline</p>
          </div>

          {/* Multidisciplinary Course (MDC) */}
          <div className="p-3.5 bg-slate-950/80 border border-emerald-500/30 rounded-xl space-y-1 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-emerald-400 uppercase tracking-wider bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                MDC Course
              </span>
              <span className="text-slate-400 font-mono">Mon–Wed 10:00–10:40</span>
            </div>
            <p className="text-sm font-bold text-white pt-1">{userProfile.mdc || 'Geology'}</p>
            <p className="text-[11px] text-slate-400">Multidisciplinary open elective</p>
          </div>

          {/* Skills / SEC */}
          <div className="p-3.5 bg-slate-950/80 border border-amber-500/30 rounded-xl space-y-1 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-amber-400 uppercase tracking-wider bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                SEC / Skills
              </span>
              <span className="text-slate-400 font-mono">Thu–Sat 10:00–10:40</span>
            </div>
            <p className="text-sm font-bold text-white pt-1">{userProfile.skills || 'HTML & Web Design'}</p>
            <p className="text-[11px] text-slate-400">Skill Enhancement Course</p>
          </div>

          {/* AEC (Ability Enhancement Course) */}
          <div className="p-3.5 bg-slate-950/80 border border-blue-500/30 rounded-xl space-y-1 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-blue-400 uppercase tracking-wider bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                AEC Course
              </span>
              <span className="text-slate-400 font-mono">02:40 – 03:20 PM</span>
            </div>
            <p className="text-sm font-bold text-white pt-1">{userProfile.aec || 'English Communication (ENL122A)'}</p>
            <p className="text-[11px] text-slate-400">Ability Enhancement communication</p>
          </div>

          {/* Value Addition (VAC I & II) */}
          <div className="p-3.5 bg-slate-950/80 border border-purple-500/30 rounded-xl space-y-1 relative overflow-hidden">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-purple-400 uppercase tracking-wider bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                VAC I & II
              </span>
              <span className="text-slate-400 font-mono">02:00 – 02:40 PM</span>
            </div>
            <p className="text-xs font-bold text-white pt-1 line-clamp-1">{userProfile.vac1 || 'Environmental Science (ESE122V)'}</p>
            <p className="text-xs font-bold text-slate-300 line-clamp-1">{userProfile.vac2 || 'Health & Wellness (HWO122V)'}</p>
          </div>

        </div>

      </div>

      {/* ========================================================================= */}
      {/* 🛠️ MODAL 1: EDIT PERSONAL PROFILE DETAILS */}
      {/* ========================================================================= */}
      {isEditProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh] text-slate-100">
            
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/95 sticky top-0 z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Edit Profile Details</h3>
                  <p className="text-[11px] text-slate-400">Update your name, roll number, and avatar photo</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditProfileModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveProfile} className="p-5 space-y-4 overflow-y-auto">
              
              {/* Photo & Avatar Selection */}
              <div className="flex flex-col items-center gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800">
                <div className="relative group">
                  {editPhotoUrl ? (
                    <img 
                      src={editPhotoUrl} 
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 rounded-xl object-cover border-2 border-emerald-500/50 shadow-md"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-emerald-950/60 border-2 border-emerald-500/40 flex items-center justify-center text-4xl shadow-inner">
                      {editAvatar}
                    </div>
                  )}

                  {isCompressing && (
                    <div className="absolute inset-0 bg-slate-950/80 rounded-xl flex items-center justify-center text-xs text-emerald-400 gap-1">
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    </div>
                  )}
                </div>

                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handlePhotoUpload} 
                  accept="image/*" 
                  className="hidden" 
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isCompressing}
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg flex items-center gap-1.5 border border-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{isCompressing ? 'Compressing...' : editPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                  </button>

                  {editPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditPhotoUrl('');
                        setCompressionNotice(null);
                      }}
                      className="px-2.5 py-1.5 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 text-xs rounded-lg border border-rose-800/40 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {compressionNotice && (
                  <p className="text-[10px] text-emerald-300 flex items-center gap-1">
                    <FileCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{compressionNotice}</span>
                  </p>
                )}

                {/* Emoji Avatars */}
                <div className="w-full pt-2 border-t border-slate-800/80">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 text-center">
                    Or Choose Emoji Avatar
                  </label>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {AVATARS.map(avatar => (
                      <button
                        key={avatar}
                        type="button"
                        onClick={() => {
                          setEditAvatar(avatar);
                          setEditPhotoUrl('');
                        }}
                        className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center transition-all cursor-pointer ${
                          editAvatar === avatar && !editPhotoUrl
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

              {/* Text Fields */}
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    placeholder="Enter full student name"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Roll / Institutional ID</label>
                  <input
                    type="text"
                    value={editRollNumber}
                    onChange={(e) => setEditRollNumber(e.target.value)}
                    placeholder="e.g. ROLL-2024-001"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {saveErrorMsg && (
                <div className="p-2.5 bg-rose-950/60 border border-rose-600 text-rose-300 text-xs rounded-xl flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{saveErrorMsg}</span>
                </div>
              )}

              {/* Submit Footer */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditProfileModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>Save Profile</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 🛠️ MODAL 2: EDIT CURRICULUM COURSES & PAPERS */}
      {/* ========================================================================= */}
      {isEditCoursesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh] text-slate-100">
            
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/95 sticky top-0 z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Edit Curriculum Courses</h3>
                  <p className="text-[11px] text-slate-400">Update your Major, Minor, MDC, SEC, VAC & AEC subjects</p>
                </div>
              </div>
              <button
                onClick={() => setIsEditCoursesModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveCourses} className="p-5 space-y-4 overflow-y-auto">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                
                {/* Semester */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Current Semester</label>
                  <select
                    value={editSemester}
                    onChange={(e) => setEditSemester(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {SEMESTERS.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Section */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Class Section</label>
                  <select
                    value={editSection}
                    onChange={(e) => setEditSection(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {SECTIONS.map(sec => (
                      <option key={sec} value={sec}>{sec}</option>
                    ))}
                  </select>
                </div>

                {/* Major */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Major Subject (11:20–12:00)</label>
                  <input
                    type="text"
                    value={editMajor}
                    onChange={(e) => setEditMajor(e.target.value)}
                    placeholder="e.g. Information Technology / Physics"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Minor */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Minor Subject (10:40–11:20)</label>
                  <input
                    type="text"
                    value={editMinor}
                    onChange={(e) => setEditMinor(e.target.value)}
                    placeholder="e.g. Applied IT / Mathematics"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* MDC */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">MDC Subject (Mon–Wed 10:00–10:40)</label>
                  <input
                    type="text"
                    value={editMdc}
                    onChange={(e) => setEditMdc(e.target.value)}
                    placeholder="e.g. Geology / Chemistry"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* SEC / Skills */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Skills / SEC (Thu–Sat 10:00–10:40)</label>
                  <input
                    type="text"
                    value={editSkills}
                    onChange={(e) => setEditSkills(e.target.value)}
                    placeholder="e.g. HTML & Web Design"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* AEC */}
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-300 mb-1">AEC Course (2:40–3:20 PM)</label>
                  <input
                    type="text"
                    value={editAec}
                    onChange={(e) => setEditAec(e.target.value)}
                    placeholder="English Communication Skills (ENL122A)"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    onClick={() => setEditAec('English Communication Skills (ENL122A)')}
                    className="mt-1 text-[10px] text-blue-400 hover:text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20 cursor-pointer"
                  >
                    Auto-Fill: English Communication Skills (ENL122A)
                  </button>
                </div>

                {/* VAC 1 */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">VAC I (Value Addition 2:00–2:40)</label>
                  <input
                    type="text"
                    value={editVac1}
                    onChange={(e) => setEditVac1(e.target.value)}
                    placeholder="e.g. Environmental Science (ESE122V)"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <div className="mt-1 flex flex-wrap gap-1">
                    {VAC_OPTIONS.slice(0, 2).map(opt => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setEditVac1(opt.name)}
                        className="text-[10px] text-slate-300 hover:text-emerald-400 bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 cursor-pointer"
                      >
                        {opt.code}
                      </button>
                    ))}
                  </div>
                </div>

                {/* VAC 2 */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">VAC II (Value Addition 2:00–2:40)</label>
                  <input
                    type="text"
                    value={editVac2}
                    onChange={(e) => setEditVac2(e.target.value)}
                    placeholder="e.g. Health And Wellness (HWO122V)"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <div className="mt-1 flex flex-wrap gap-1">
                    {VAC_OPTIONS.slice(2).map(opt => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setEditVac2(opt.name)}
                        className="text-[10px] text-slate-300 hover:text-emerald-400 bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 cursor-pointer"
                      >
                        {opt.code}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Course Programme & Department */}
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Programme</label>
                  <input
                    type="text"
                    value={editCourse}
                    onChange={(e) => setEditCourse(e.target.value)}
                    placeholder="Undergraduate Programme (FYUP)"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Department</label>
                  <input
                    type="text"
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value)}
                    placeholder="Faculty of Sciences"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

              </div>

              {saveErrorMsg && (
                <div className="p-2.5 bg-rose-950/60 border border-rose-600 text-rose-300 text-xs rounded-xl flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{saveErrorMsg}</span>
                </div>
              )}

              {/* Submit Footer */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditCoursesModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>Save Courses</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
