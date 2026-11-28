// WhatsApp hand-off with a ready-made introduction (HD-32: no in-app chat, NG3).
// Pakistani mobile numbers are stored as 03XXXXXXXXX; wa.me needs the international form 923XXXXXXXXX.

const CATEGORY_PHRASES = {
  friend: 'friends',
  studyPartner: 'study partners',
  roommate: 'potential roommates',
};

function joinWithAnd(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function whatsappIntroLink(contactNumber, otherName, categories = []) {
  const international = `92${contactNumber.replace(/\D/g, '').replace(/^0/, '')}`;
  const firstName = (otherName ?? '').trim().split(/\s+/)[0] || 'there';
  const phrases = categories.map((c) => CATEGORY_PHRASES[c]).filter(Boolean);
  const how = phrases.length ? ` as ${joinWithAnd(phrases)}` : '';
  const text = `Hi ${firstName}! We connected${how} on the Verified Student Platform.`;
  return `https://wa.me/${international}?text=${encodeURIComponent(text)}`;
}
