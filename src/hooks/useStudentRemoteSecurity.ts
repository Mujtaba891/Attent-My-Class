import { useEffect, useRef } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { auth, db } from '../firebase/config';
import { isDeviceRevoked, clearStudentSession } from '../utils/studentSecurity';
import { UserProfile } from '../types';

interface RemoteSecurityOptions {
  onSessionRevoked?: (message: string) => void;
  onAccountStatusChange?: (status: 'active' | 'locked', reason?: string, profile?: UserProfile) => void;
}

/**
 * Real-time Session Revocation & Remote Security Hook
 * Continuously listens to the student's Firestore document.
 * 
 * - SCENARIO A: Remote Revocation / Quick Reactivate on Primary Phone
 *   If admin unlocks/reactivates or revokes this secondary device (revokedDeviceId === currentDeviceId),
 *   it immediately terminates the session on this device, clears local tokens, signs out from Firebase,
 *   and redirects to login WITHOUT re-locking the primary account.
 * 
 * - SCENARIO B: Account Locked Flag
 *   If accountStatus === 'locked', notifies the parent component to display the Locked Account interface.
 */
export function useStudentRemoteSecurity(
  studentId: string | undefined | null,
  currentDeviceId: string,
  options?: RemoteSecurityOptions
) {
  const isRevokingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!studentId || !currentDeviceId) return;

    isRevokingRef.current = false;
    const studentDocRef = doc(db, 'students', studentId);

    const unsubscribe = onSnapshot(studentDocRef, async (snapshot) => {
      if (!snapshot.exists()) return;

      const data = snapshot.data() as UserProfile & Record<string, any>;

      // 🛑 SCENARIO A: This device has been explicitly REVOKED by Admin Quick Reactivate
      const isRevoked = isDeviceRevoked(data, currentDeviceId);

      if (isRevoked && !isRevokingRef.current) {
        isRevokingRef.current = true;
        console.warn('⚠️ Session revoked by administrator. Logging out this device...');

        // 1. Wipe local device storage & tokens
        await clearStudentSession();

        // 2. Sign out from Firebase Auth
        try {
          await signOut(auth);
        } catch (e) {
          // ignore signout errors if already disconnected
        }

        const alertMsg = 'Your session on this device was terminated by the administrator. Please log in from your primary registered phone.';
        
        if (options?.onSessionRevoked) {
          options.onSessionRevoked(alertMsg);
        } else {
          // Fallback UI notification
          alert(alertMsg);
          window.location.href = '/';
        }
        return;
      }

      // 🛑 SCENARIO B: Account is locked due to an unresolved security flag
      if (data.accountStatus === 'locked') {
        console.warn('🔒 Account is locked by admin:', data.lockReason);
        if (options?.onAccountStatusChange) {
          options.onAccountStatusChange('locked', data.lockReason, data);
        }
      } else if (data.accountStatus === 'active') {
        if (options?.onAccountStatusChange) {
          options.onAccountStatusChange('active', undefined, data);
        }
      }
    }, (error) => {
      console.warn('Student remote security sync notice:', error);
    });

    return () => {
      unsubscribe();
    };
  }, [studentId, currentDeviceId, options]);
}
