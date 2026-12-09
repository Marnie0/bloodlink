// Talks to /api/notifications. The login cookie is sent by the browser (same site, through the proxy).

export async function getNotifications() {
  const response = await fetch('/api/notifications');
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  return body.data; // { notifications, unread }
}

export function markNotificationRead(id) {
  return fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
}

export function markAllNotificationsRead() {
  return fetch('/api/notifications/read-all', { method: 'PATCH' });
}

const relative = new Intl.RelativeTimeFormat('ar-EG', { numeric: 'auto' });

// "قبل ١٠ دقائق", "قبل ساعة واحدة", "أمس", "قبل ٣ أيام"
export function timeAgo(date) {
  const minutes = Math.round((new Date(date).getTime() - Date.now()) / 60000);
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return relative.format(hours, 'hour');
  return relative.format(Math.round(hours / 24), 'day');
}
