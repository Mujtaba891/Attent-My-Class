import { doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase/config';
import { UserProfile } from '../types';

/**
 * Checks if a given device ID is in the revoked/force-logged out state for a student
 */
export function isDeviceRevoked(studentData: any, deviceId: string): boolean {
  if (!studentData || !deviceId) return false;
  
  if (studentData.revokedDeviceId === deviceId) return true;
  if (studentData.forceLogoutDeviceId === deviceId) return true;
  if (Array.isArray(studentData.revokedDeviceIds) && studentData.revokedDeviceIds.includes(deviceId)) {
    return true;
  }
  
  return false;
}

/**
 * Wipes all local session storage and signs out the student cleanly
 */
export async function clearStudentSession(): Promise<void> {
  try {
    localStorage.removeItem('student_auth_session');
    localStorage.removeItem('student_token');
    localStorage.removeItem('geo_student_user_cache');
    await signOut(auth);
  } catch (err) {
    console.warn('Error clearing student session:', err);
  }
}

/**
 * Hardware Fingerprint Check Guard
 * Runs before login or QR scanning to enforce single-device integrity
 * without causing re-flagging loops on revoked secondary devices.
 */
export async function verifyStudentDeviceBeforeScan(
  studentId: string,
  currentDeviceId: string,
  currentDeviceModel: string
): Promise<{ authorized: boolean; profile?: UserProfile }> {
  if (!studentId) {
    throw new Error('Student ID is required for device verification.');
  }

  const studentDocRef = doc(db, 'students', studentId);
  let snap = await getDoc(studentDocRef).catch(() => null);
  
  // Fallback to users collection if students doc is absent
  if (!snap || !snap.exists()) {
    const userDocRef = doc(db, 'users', studentId);
    snap = await getDoc(userDocRef).catch(() => null);
  }

  if (!snap || !snap.exists()) {
    throw new Error('Student profile not found.');
  }

  const student = snap.data() as UserProfile & Record<string, any>;

  // 1. If this device is already in the revoked list, immediately reject & clean logout (DO NOT RE-LOCK)
  if (isDeviceRevoked(student, currentDeviceId)) {
    await clearStudentSession();
    throw new Error('This device has been unlinked. Please use your primary registered device.');
  }

  // 2. If account is currently locked, do not allow scan
  if (student.accountStatus === 'locked') {
    throw new Error(`Account locked: ${student.lockReason || 'Unregistered device detected. Contact your teacher.'}`);
  }

  // 3. First time login / Initial binding: Bind the device
  const authorizedId = student.authorizedDeviceId || student.boundDeviceId;
  if (!authorizedId) {
    const nowIso = new Date().toISOString();
    const updatePayload = {
      authorizedDeviceId: currentDeviceId,
      boundDeviceId: currentDeviceId,
      authorizedDeviceModel: currentDeviceModel,
      deviceInfo: currentDeviceModel,
      accountStatus: 'active' as const,
      updatedAt: nowIso,
    };

    await updateDoc(studentDocRef, updatePayload).catch(async () => {
      await setDoc(studentDocRef, updatePayload, { merge: true });
    });

    const userDocRef = doc(db, 'users', studentId);
    await setDoc(userDocRef, updatePayload, { merge: true }).catch(() => {});

    return { authorized: true, profile: { ...student, ...updatePayload } };
  }

  // 4. Authorized device match: Allow attendance scan
  if (authorizedId === currentDeviceId) {
    return { authorized: true, profile: student };
  }

  // 5. Device mismatch (New device attempting scan without authorization)
  // Lock the account and notify admin portal ONCE
  const nowIso = new Date().toISOString();
  const lockPayload = {
    accountStatus: 'locked' as const,
    lockReason: `Unauthorized hardware login: Attempted from ${currentDeviceModel} (${currentDeviceId.slice(0, 16)})`,
    lastMismatchDetectedAt: nowIso,
    lastMismatchDetails: {
      attemptedDeviceId: currentDeviceId,
      attemptedDeviceModel: currentDeviceModel,
      detectedAt: nowIso,
    },
    updatedAt: nowIso,
  };

  await updateDoc(studentDocRef, lockPayload).catch(async () => {
    await setDoc(studentDocRef, lockPayload, { merge: true });
  });

  const userDocRef = doc(db, 'users', studentId);
  await setDoc(userDocRef, lockPayload, { merge: true }).catch(() => {});

  throw new Error('Hardware mismatch detected. Your account has been secured and sent for teacher verification.');
}
