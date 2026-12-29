// VitePWA already registers the worker. Mobile browsers require persistent
// notifications through its registration and reject the desktop constructor.
export async function showBrowserNotification(title: string, body: string, tag?: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;

  const options: NotificationOptions = { body, tag, icon: '/icon-192.png' };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.active && registration.showNotification) {
      await registration.showNotification(title, options);
      return;
    }
    new Notification(title, options);
  } catch {
    // Permission can change after the check. In-app notifications still work.
  }
}
