// Dates are shown and entered in Pakistan time (PRD D-06). The server stores UTC.
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000; // UTC+5, no daylight saving

export function formatPkt(value) {
  return new Date(value).toLocaleString('en-PK', {
    timeZone: 'Asia/Karachi',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// UTC date -> "YYYY-MM-DDTHH:mm" in Pakistan time, for <input type="datetime-local">.
export function toPktInputValue(value) {
  return new Date(new Date(value).getTime() + PKT_OFFSET_MS).toISOString().slice(0, 16);
}

export function timeAgo(date) {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(date).getTime()) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}
