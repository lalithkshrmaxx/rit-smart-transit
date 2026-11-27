// Notification and Sound Dispatcher for RIT Smart Transit

/**
 * Register the Service Worker for background PWA push notifications
 */
export async function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      return reg;
    } catch (err) {
      console.warn('Service Worker registration skipped or failed:', err);
    }
  }
  return null;
}

/**
 * Check if browser supports notifications
 */
export function isNotificationSupported() {
  return 'Notification' in window;
}

/**
 * Request notification permission from user
 */
export async function requestNotificationPermission() {
  if (!isNotificationSupported()) {
    return 'unsupported';
  }
  try {
    const permission = await Notification.requestPermission();
    return permission; // 'granted', 'denied', or 'default'
  } catch (err) {
    console.error('Error requesting notification permission:', err);
    return 'denied';
  }
}

/**
 * Play a high-fidelity two-tone chime alert using Web Audio API
 * (Doesn't rely on external mp3 files, works instantly offline)
 */
export function playBusChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    // Resume if suspended (browser autoplay policy)
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const now = ctx.currentTime;

    // First Chime Tone (Note D5 - 587.33 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);

    gain1.gain.setValueAtTime(0.001, now);
    gain1.gain.exponentialRampToValueAtTime(0.35, now + 0.05);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.45);

    // Second Chime Tone (Note A5 - 880 Hz, higher pleasant chime)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.18);

    gain2.gain.setValueAtTime(0.001, now + 0.18);
    gain2.gain.exponentialRampToValueAtTime(0.4, now + 0.23);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.18);
    osc2.stop(now + 0.9);
  } catch (err) {
    console.warn('AudioContext playback error:', err);
  }
}

/**
 * Display a system / push notification on phone or desktop
 */
export async function triggerBusNotification(title, options = {}) {
  // Always play the audible chime
  playBusChime();

  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }

  const notificationOptions = {
    icon: '/pwa-icon.svg',
    badge: '/pwa-icon.svg',
    vibrate: [300, 100, 300, 100, 300],
    tag: 'bus-approach-alert',
    renotify: true,
    ...options,
  };

  // Try via Service Worker first (for mobile background support)
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(title, notificationOptions);
        return true;
      }
    }
  } catch (err) {
    console.warn('Service Worker notification failed, falling back to window Notification:', err);
  }

  // Fallback to standard window Notification
  try {
    new Notification(title, notificationOptions);
    return true;
  } catch (err) {
    console.warn('Window Notification failed:', err);
    return false;
  }
}
