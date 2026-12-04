import { getMessaging, getToken, isSupported as isMessagingSupported } from 'firebase/messaging';
import { app } from './firebase';

const SW_PATH = '/firebase-messaging-sw.js';

export function isBrowserNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export async function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const registration = await navigator.serviceWorker.register(SW_PATH);
    await navigator.serviceWorker.ready;
    return registration;
  } catch {
    return null;
  }
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  if (window.Notification.permission === 'granted') return 'granted';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

/**
 * Enregistre l'appareil auprès de Firebase Cloud Messaging (FCM) pour recevoir
 * des notifications Push même lorsque l'application est fermée.
 */
export async function registerBackgroundPushToken(): Promise<string | null> {
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY as string | undefined;
  if (!app || !vapidKey) return null;

  try {
    const supported = await isMessagingSupported();
    if (!supported) return null;

    const swRegistration = await registerNotificationServiceWorker();
    if (!swRegistration) return null;

    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swRegistration,
    });
    return token || null;
  } catch {
    return null;
  }
}

export function isVapidConfigured(): boolean {
  return Boolean(import.meta.env.VITE_FIREBASE_VAPID_KEY);
}

/**
 * Affiche une notification système (passe en priorité par le Service Worker
 * pour être compatible Android Chrome & iOS PWA).
 */
export async function sendBrowserNotification(title: string, body: string): Promise<void> {
  if (!isBrowserNotificationSupported()) return;
  if (window.Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg =
        (await navigator.serviceWorker.getRegistration(SW_PATH)) ??
        (await registerNotificationServiceWorker());
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/icon.svg',
          badge: '/icon.svg',
          tag: 'mon-budget-alert',
        });
        return;
      }
    }
    new window.Notification(title, {
      body,
      icon: '/icon.svg',
      badge: '/icon.svg',
    });
  } catch {
    // Ignore si le navigateur bloque la notification
  }
}
