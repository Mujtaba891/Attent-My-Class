import React, { useState } from 'react';
import { 
  FileEdit, Plus, Clock, CheckCircle2, XCircle, AlertCircle, 
  Calendar, ShieldCheck, AlertTriangle, MessageSquare, Send, RefreshCw
} from 'lucide-react';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { UserProfile, AttendanceSession, CorrectionRequest } from '../types';
import { getCorrectionQuotaInfo } from '../utils/attendance';

interface CorrectionRequestsViewProps {
  userProfile: UserProfile;
  requests: CorrectionRequest[];
  sessions: AttendanceSession[];
  onNewRequestCreated: (newReq: CorrectionRequest) => void;
  selectedPreFillSession?: AttendanceSession | null;
  onClearPreFill?: () => void;
}

export const CorrectionRequestsView: React.FC<CorrectionRequestsViewProps> = ({
  userProfile,
  requests,
  sessions,
  onNewRequestCreated,
  selectedPreFillSession,
  onClearPreFill
}) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(!!selectedPreFillSession);
  const [targetDate, setTargetDate] = useState<string>(selectedPreFillSession?.date || '');
  const [selectedSessionId, setSelectedSessionId] = useState<string>(selectedPreFillSession?.id || '');
  const [reasonCategory, setReasonCategory] = useState<'Medical' | 'Official College Duty' | 'Device / Network Glitch' | 'Academic / Practical Excursion' | 'Other'>('Medical');
  const [reasonDetails, setReasonDetails] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const quotaInfo = getCorrectionQuotaInfo(requests);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();

    if (quotaInfo.isLimitReached) {
      setFormError('Monthly quota reached. Maximum 2 correction requests are allowed per calendar month.');
      return;
    }

    if (!targetDate) {
      setFormError('Please select the attendance date you wish to dispute.');
      return;
    }

    if (!reasonDetails.trim() || reasonDetails.length < 10) {
      setFormError('Please provide a detailed explanation (minimum 10 characters).');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const cleanRand = Math.random().toString(36).replace(/[^a-zA-Z0-9]/g, '').substring(0, 6);
      const requestId = `req_${Date.now()}_${cleanRand}`;
      const nowIso = new Date().toISOString();
      const currentMonthKey = quotaInfo.currentMonthKey;

      const newReq: CorrectionRequest = {
        id: requestId,
        studentId: userProfile.id,
        studentUid: userProfile.id,
        studentName: userProfile.fullName,
        sessionId: selectedSessionId || undefined,
        attendanceDate: targetDate,
        subject: userProfile.mdc || userProfile.major || 'Class Lecture',
        status: 'pending',
        requestStatus: 'pending',
        reasonCategory: reasonCategory,
        reasonDetails: reasonDetails.trim(),
        monthKey: currentMonthKey,
        createdAt: nowIso
      };

      // Write to correctionRequests collection as per Firestore rules
      await setDoc(doc(db, 'correctionRequests', requestId), newReq);

      onNewRequestCreated(newReq);
      setIsModalOpen(false);
      setReasonDetails('');
      if (onClearPreFill) onClearPreFill();
    } catch (err: any) {
      console.error('Request submit error:', err);
      setFormError(err?.message || 'Failed to submit correction request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
      
      {/* Title & Quota Allowance Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 pb-3 sm:pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">Attendance Correction Requests</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Submit formal disputes for missed class session attendance
          </p>
        </div>

        <button
          id="open-correction-modal-btn"
          onClick={() => setIsModalOpen(true)}
          disabled={quotaInfo.isLimitReached}
          className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-xs sm:text-sm rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          <span>New Correction Request</span>
        </button>
      </div>

      {/* Monthly Quota Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Monthly Allowance Quota ({quotaInfo.currentMonthKey})</h3>
            <p className="text-xs text-slate-400">
              Department policy restricts student correction submissions to <strong className="text-slate-200">2 per calendar month</strong>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Used</span>
            <span className="font-extrabold text-white text-base">{quotaInfo.used} / {quotaInfo.limit}</span>
          </div>
          <div className="h-7 w-px bg-slate-800" />
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Remaining</span>
            <span className={`font-extrabold text-base ${quotaInfo.remaining > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {quotaInfo.remaining}
            </span>
          </div>
        </div>
      </div>

      {/* Requests History List */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-white">Request History</h2>

        {requests.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
            <FileEdit className="w-8 h-8 mx-auto mb-2 text-slate-600" />
            <p>You have not submitted any correction requests for this month.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map(req => {
              const statusStr = (req.status || req.requestStatus || 'pending').toLowerCase();
              return (
                <div 
                  key={req.id} 
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/20">
                        Date: {req.attendanceDate}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs font-semibold text-slate-300">{req.reasonCategory}</span>
                    </div>

                    {/* Status Badge */}
                    <div>
                      {statusStr === 'pending' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 text-amber-300 border border-amber-500/20 rounded-full text-xs font-bold">
                          <Clock className="w-3 h-3" /> Pending Review
                        </span>
                      )}
                      {statusStr === 'approved' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 rounded-full text-xs font-bold">
                          <CheckCircle2 className="w-3 h-3" /> Approved by Lecturer
                        </span>
                      )}
                      {statusStr === 'rejected' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-500/10 text-rose-300 border border-rose-500/20 rounded-full text-xs font-bold">
                          <XCircle className="w-3 h-3" /> Rejected
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Reason Details */}
                  <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                    <strong className="text-slate-400 block text-[10px] uppercase font-semibold mb-1">Student Justification:</strong>
                    {req.reasonDetails}
                  </p>

                  {/* Admin / Lecturer Decision Feedback if reviewed */}
                  {req.adminComment && (
                    <div className="p-3 bg-slate-800/80 border border-slate-700 rounded-xl text-xs space-y-1">
                      <p className="text-[10px] font-semibold uppercase text-emerald-400 flex items-center gap-1">
                        <MessageSquare className="w-3 h-3" /> Instructor Decision Note
                      </p>
                      <p className="text-slate-200">{req.adminComment}</p>
                      {req.reviewedAt && (
                        <p className="text-[10px] text-slate-400">Reviewed on: {new Date(req.reviewedAt).toLocaleDateString()}</p>
                      )}
                    </div>
                  )}

                  <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1">
                    <span>Submitted: {new Date(req.createdAt).toLocaleString()}</span>
                    <span>Requested Change: Absent → Present</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Submission Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl space-y-3 sm:space-y-4">
            
            <div className="flex justify-between items-center pb-2 sm:pb-3 border-b border-slate-800">
              <h3 className="text-sm sm:text-base font-bold text-white">Submit Attendance Correction Request</h3>
              <button 
                onClick={() => {
                  setIsModalOpen(false);
                  if (onClearPreFill) onClearPreFill();
                }}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="space-y-3 sm:space-y-4">
              
              <div>
                <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Target Class Date (YYYY-MM-DD)
                </label>
                <select
                  value={targetDate}
                  onChange={(e) => {
                    setTargetDate(e.target.value);
                    const s = sessions.find(sess => sess.date === e.target.value);
                    if (s) setSelectedSessionId(s.id);
                  }}
                  className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                  required
                >
                  <option value="">Select missed class date...</option>
                  {sessions.map(s => (
                    <option key={s.id} value={s.date}>
                      {s.date} — {s.topic.slice(0, 45)}...
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Reason Category
                </label>
                <select
                  value={reasonCategory}
                  onChange={(e) => setReasonCategory(e.target.value as any)}
                  className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="Medical">Medical / Health Absence</option>
                  <option value="Official College Duty">Official College / Dept Duty</option>
                  <option value="Field Geological Excursion">Field Geological Excursion</option>
                  <option value="Device / Network Glitch">Device / Technical Glitch during QR scan</option>
                  <option value="Other">Other Legitimate Reason</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] sm:text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1">
                  Detailed Explanation
                </label>
                <textarea
                  rows={2}
                  value={reasonDetails}
                  onChange={(e) => setReasonDetails(e.target.value)}
                  placeholder="Explain why you were unable to scan..."
                  className="w-full px-3 py-2 sm:px-3.5 sm:py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-emerald-500 min-h-[60px]"
                  required
                  minLength={10}
                  maxLength={500}
                />
                <span className="text-[10px] text-slate-400">{reasonDetails.length} / 500 characters</span>
              </div>

              {formError && (
                <div className="p-3 bg-rose-950/60 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    if (onClearPreFill) onClearPreFill();
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  id="submit-correction-form-btn"
                  type="submit"
                  disabled={isSubmitting || quotaInfo.isLimitReached}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Request</span>
                    </>
                  )}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
};
