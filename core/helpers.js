// ============================================
// STORM CYBER MD - CORE HELPERS
// DEVELOPED BY STORM X
// ============================================

export const delay = (ms) =>
  new Promise(resolve => setTimeout(resolve, ms));

export function toSmallCaps(text) {
  const map = {
    a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ',
    e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ',
    i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ',
    m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ',
    q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
    u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x',
    y: 'ʏ', z: 'ᴢ'
  };

  return text.toLowerCase()
    .split('')
    .map(char => map[char] || char)
    .join('');
}


// ============================================
// FORMAT DATE AND TIME
// ============================================

export function fmtTime(timestamp) {
  if (!timestamp) return 'unknown';

  const date = new Date(timestamp);

  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
