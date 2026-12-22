import { translateText } from '../lib/translate.js';
import config from '../config.js';
function toSC(s) {
  const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
  return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
}
export default {
  name: "vvdebug",
  aliases: ["vvdbg"],
  description: "Debug view once",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    try {
      const ctx = m.message?.extendedTextMessage?.contextInfo || {};
      const q1 = m.quoted || null;
      const q2 = ctx.quotedMessage || null;
      let out = `m.quoted exists: ${!!q1}\n`;
      out += `m.quoted keys: ${q1 ? Object.keys(q1).join(',') : 'none'}\n`;
      out += `ctx.quotedMessage keys: ${q2 ? Object.keys(q2).join(',') : 'none'}\n`;
      out += `ctx.stanzaId: ${ctx.stanzaId || 'none'}\n`;
      out += `ctx.participant: ${ctx.participant || 'none'}\n`;
      if (q2) {
        const inner = q2.viewOnceMessageV2?.message || q2.viewOnceMessage?.message || q2.ephemeralMessage?.message?.viewOnceMessageV2?.message || q2;
        out += `inner keys: ${inner ? Object.keys(inner).join(',') : 'none'}\n`;
        const media = inner?.imageMessage || inner?.videoMessage || inner?.audioMessage;
        out += `has media: ${!!media}\n`;
        if (media) out += `media keys: ${Object.keys(media).join(',')}\n` + `directPath: ${media.directPath ? 'YES ' + media.directPath.slice(0,40) : 'NO - MISSING!'}\n` + `url: ${media.url ? 'YES' : 'NO'}\n` + `mimetype: ${media.mimetype || 'none'}\n`;
      }
      out += `m.message keys: ${m.message ? Object.keys(m.message).join(',') : 'none'}\n`;
      out += `baileys: check package.json version`;
      await sock.sendMessage(chatId, { text: out }, { quoted: m });
    } catch (e) {
      await sock.sendMessage(chatId, { text: 'vvdebug error: ' + e.message }, { quoted: m });
    }
  }
};
