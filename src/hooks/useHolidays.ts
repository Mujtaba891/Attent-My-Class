import { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase/config';
import { CollegeHoliday } from '../types';
import { 
  MASTER_ACADEMIC_HOLIDAYS_2025_2026, 
  getHolidayForDate, 
  getTodayHoliday,
  formatDateToYYYYMMDD
} from '../data/holidaysData';

export function useHolidays() {
  const [holidays, setHolidays] = useState<CollegeHoliday[]>(MASTER_ACADEMIC_HOLIDAYS_2025_2026);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe = () => {};

    try {
      const holidaysCol = collection(db, 'holidays');
      unsubscribe = onSnapshot(holidaysCol, (snapshot) => {
        if (!snapshot.empty) {
          const list: CollegeHoliday[] = [];
          snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            list.push({
              id: docSnap.id,
              date: data.date || docSnap.id,
              name: data.name || data.title || 'Official Holiday',
              description: data.description || '',
              category: data.category || 'gazetted',
              typeLabel: data.typeLabel || 'Gazetted Holiday',
              isCollegeClosed: data.isCollegeClosed !== undefined ? Boolean(data.isCollegeClosed) : true,
              symbol: data.symbol || '🏛️',
              academicYear: data.academicYear || '2025-2026',
              createdAt: data.createdAt || '',
              updatedAt: data.updatedAt || '',
              updatedBy: data.updatedBy || ''
            });
          });

          // Sort by date ascending
          list.sort((a, b) => a.date.localeCompare(b.date));

          // Merge any fallback master holidays that might not be in Firestore yet
          const map = new Map<string, CollegeHoliday>();
          MASTER_ACADEMIC_HOLIDAYS_2025_2026.forEach(h => map.set(h.date, h));
          list.forEach(h => map.set(h.date, h));

          const merged = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
          setHolidays(merged);
        } else {
          setHolidays(MASTER_ACADEMIC_HOLIDAYS_2025_2026);
        }
        setLoading(false);
      }, (err) => {
        console.warn('Firestore holidays listener notice (using local academic calendar):', err);
        setHolidays(MASTER_ACADEMIC_HOLIDAYS_2025_2026);
        setLoading(false);
      });
    } catch (e) {
      console.warn('Failed to attach holidays snapshot listener:', e);
      setHolidays(MASTER_ACADEMIC_HOLIDAYS_2025_2026);
      setLoading(false);
    }

    return () => unsubscribe();
  }, []);

  const todayStr = formatDateToYYYYMMDD(new Date());
  const todayHoliday = getHolidayForDate(todayStr, holidays);
  const isTodayClosed = Boolean(todayHoliday && todayHoliday.isCollegeClosed);

  return {
    holidays,
    todayHoliday,
    isTodayClosed,
    loading,
    error,
    getHolidayForDate: (dateInput: Date | string) => getHolidayForDate(dateInput, holidays)
  };
}
