import { AttendanceSession } from '../types';

/**
 * Robust QR code payload extractor.
 * Can parse JSON formatted QR codes, URL query parameters, key=value formats, or plain string session tokens.
 */
export function extractClassroomToken(rawText: string): string {
  if (!rawText) return '';
  const trimmed = rawText.trim();

  // Check if payload is valid JSON
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed.sessionToken) return String(parsed.sessionToken).trim();
      if (parsed.token) return String(parsed.token).trim();
      if (parsed.sessionId) return String(parsed.sessionId).trim();
      if (parsed.id) return String(parsed.id).trim();
    } catch {
      // Fall through to plain string extraction
    }
  }

  // Check if payload is a URL containing token parameter
  if (trimmed.includes('http://') || trimmed.includes('https://')) {
    try {
      const url = new URL(trimmed);
      const token = url.searchParams.get('token') || url.searchParams.get('sessionToken') || url.searchParams.get('session');
      if (token) return token.trim();
    } catch {
      // Fall through
    }
  }

  // Check for key=value format (e.g., token=ABC123)
  const tokenMatch = trimmed.match(/(?:token|session|id)=([a-zA-Z0-9_-]+)/i);
  if (tokenMatch && tokenMatch[1]) {
    return tokenMatch[1].trim();
  }

  // Plain string token
  return trimmed;
}

/**
 * If the QR code itself is a complete JSON payload containing the real session attributes
 * (such as encoded by faculty projector apps), parse and return it.
 * Otherwise returns null so the app looks up the real session record from Firestore.
 */
export function parseSessionFromQR(rawScannedText: string): AttendanceSession | null {
  if (!rawScannedText) return null;
  const trimmed = rawScannedText.trim();

  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed.id || parsed.sessionToken || parsed.subject) {
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        return {
          id: String(parsed.id || parsed.sessionId || `CLASS-${dateStr}`).trim(),
          sessionToken: String(parsed.sessionToken || parsed.token || parsed.id).trim(),
          subject: parsed.subject || parsed.course || 'Classroom Lecture',
          subjectType: parsed.subjectType,
          topic: parsed.topic || 'Classroom Session',
          classroom: parsed.classroom || parsed.room || 'Classroom',
          instructor: parsed.instructor || parsed.teacher || 'Faculty Member',
          date: parsed.date || dateStr,
          startTime: parsed.startTime || '10:00 AM',
          endTime: parsed.endTime || '10:40 AM',
          windowStartMinutes: typeof parsed.windowStartMinutes === 'number' ? parsed.windowStartMinutes : 600,
          windowEndMinutes: typeof parsed.windowEndMinutes === 'number' ? parsed.windowEndMinutes : 640,
          isActive: parsed.isActive !== undefined ? Boolean(parsed.isActive) : true,
          createdAt: parsed.createdAt || now.toISOString()
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}
