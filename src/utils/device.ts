const DEVICE_STORAGE_KEY = 'geo_attend_device_uuid_v1';

/**
 * Generates a persistent cryptographic hardware/device fingerprint
 */
export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (existing && existing.length > 10) {
      return existing;
    }

    // Generate hardware/browser fingerprint signature
    const screenDetails = `${window.screen.width}x${window.screen.height}x${window.screen.colorDepth}`;
    const navDetails = `${navigator.userAgent}_${navigator.language}_${navigator.hardwareConcurrency || 4}`;
    const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');

    const newDeviceId = `dev_${btoa(screenDetails + navDetails).slice(0, 12)}_${randomHex}`;
    localStorage.setItem(DEVICE_STORAGE_KEY, newDeviceId);
    return newDeviceId;
  } catch {
    // Fallback if localStorage access is restricted
    return `dev_fallback_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }
}

/**
 * Returns a human-friendly string describing the current device platform and browser
 */
export function getDeviceDescription(): string {
  const ua = navigator.userAgent;
  let browser = 'Browser';
  let os = 'Unknown OS';

  if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Edg')) browser = 'Edge';
  else if (ua.includes('Chrome')) browser = 'Chrome';
  else if (ua.includes('Safari')) browser = 'Safari';

  if (ua.includes('Win')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Linux')) os = 'Linux';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

  return `${browser} on ${os}`;
}

/**
 * Helper to simulate device switching for demo testing if needed
 */
export function simulateUnauthorizedDevice(): string {
  const spoofedId = `dev_unauthorized_spoof_${Date.now()}`;
  localStorage.setItem(DEVICE_STORAGE_KEY, spoofedId);
  return spoofedId;
}
