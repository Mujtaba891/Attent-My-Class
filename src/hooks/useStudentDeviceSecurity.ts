import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase/config';

export function useStudentDeviceSecurity(studentId: string | undefined | null, currentDeviceId: string) {
  const [isDeviceRevoked, setIsDeviceRevoked] = useState(false);
  const [revokeMessage, setRevokeMessage] = useState<string>('');

  useEffect(() => {
    if (!studentId || !currentDeviceId) {
      setIsDeviceRevoked(false);
      return;
    }

    let unsubscribeUsers: (() => void) | null = null;

    const studentDocRef = doc(db, 'students', studentId);

    const unsubscribe = onSnapshot(
      studentDocRef,
      (snap) => {
        if (!snap.exists()) {
          // Check fallback users collection if student document is not under students/
          if (!unsubscribeUsers) {
            const userDocRef = doc(db, 'users', studentId);
            unsubscribeUsers = onSnapshot(userDocRef, (uSnap) => {
              if (!uSnap.exists()) return;
              const uData = uSnap.data();
              const isRevoked =
                uData.revokedDeviceId === currentDeviceId ||
                uData.forceLogoutDeviceId === currentDeviceId ||
                (Array.isArray(uData.revokedDeviceIds) && uData.revokedDeviceIds.includes(currentDeviceId));

              if (isRevoked) {
                setIsDeviceRevoked(true);
                setRevokeMessage(
                  uData.logoutPromptMessage ||
                    'Your access on this secondary/unauthorized device has been revoked by your instructor. Please log out and use your primary registered device.'
                );
              } else {
                setIsDeviceRevoked(false);
              }
            });
          }
          return;
        }

        const data = snap.data();

        // Check if the current device was revoked when the instructor clicked Quick Reactivate
        const isRevoked =
          data.revokedDeviceId === currentDeviceId ||
          data.forceLogoutDeviceId === currentDeviceId ||
          (Array.isArray(data.revokedDeviceIds) && data.revokedDeviceIds.includes(currentDeviceId));

        if (isRevoked) {
          setIsDeviceRevoked(true);
          setRevokeMessage(
            data.logoutPromptMessage ||
              'Your access on this secondary/unauthorized device has been revoked by your instructor. Please log out and use your primary registered device.'
          );
        } else {
          setIsDeviceRevoked(false);
        }
      },
      (err) => {
        console.warn('Student device security snapshot listener notice:', err);
      }
    );

    return () => {
      unsubscribe();
      if (unsubscribeUsers) unsubscribeUsers();
    };
  }, [studentId, currentDeviceId]);

  return { isDeviceRevoked, revokeMessage };
}
