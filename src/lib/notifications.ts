import { isIraqiMobile, normalizeIraqiPhone } from './accountPhone.ts';

// Only an explicit broadcast may produce a null recipient. In particular,
// a missing or ambiguous phone number must never become a broadcast.
export async function resolveNotificationRecipient(
  target: 'all' | 'specific',
  phone: string,
  lookup: (phones: string[]) => Promise<{ user_id: string }[]>,
) {
  if (target === 'all') return null;
  if (!isIraqiMobile(phone)) throw new Error('أدخل رقم هاتف عراقي صحيحاً');

  const number = normalizeIraqiPhone(phone);
  const matches = await lookup([number, '0' + number, '964' + number, '+964' + number, '00964' + number]);
  if (matches.length !== 1 || !matches[0].user_id) {
    throw new Error('تعذّر تحديد حساب واحد لهذا الرقم. تحقق من رقم الهاتف.');
  }
  return matches[0].user_id;
}

// Broadcast rows are shared and cannot record individual readers. Keep only
// their IDs on this device, separately for each account.
const broadcastKey = (userId: string) => 'cute-smile:read-broadcasts:' + userId;

export function readBroadcasts(userId: string): Set<string> {
  try {
    const ids = JSON.parse(localStorage.getItem(broadcastKey(userId)) ?? '[]');
    if (Array.isArray(ids)) return new Set(ids.filter(id => typeof id === 'string'));
  } catch {
    // Ignore unavailable storage and malformed entries.
  }
  return new Set();
}

export function markBroadcastsRead(userId: string, ids: string[]) {
  if (!ids.length) return;
  const read = readBroadcasts(userId);
  ids.forEach(id => read.add(id));
  try {
    localStorage.setItem(broadcastKey(userId), JSON.stringify([...read].slice(-1000)));
  } catch {
    // The state in the open tab is still updated.
  }
}
