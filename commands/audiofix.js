import { translateText } from '../lib/translate.js';
function toSC(s) {
  const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
  return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
}
export default {
  name: "audiofix",
  aliases: ["audiofixes", "audios", "afx"],
  description: "See all audio fixes",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const toNum = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    const t = async (txt) => { try { return await translateText(txt, toNum(sock.user?.id)); } catch { return txt; } };
    const text = await t(
`🎧 ${toSC("storm audio fixes")}\n\n` +
`Reply to any audio / voice / song with one of these:\n\n` +
`1. .bass — ${toSC("heavy bass, hits hard")}\n` +
`2. .deep — ${toSC("slow + deep voice")}\n` +
`3. .blur — ${toSC("deep + blurry, u feel hits but sound is muffled / underwater")}\n` +
`4. .reverb — ${toSC("echo / hall sound")}\n` +
`5. .slow — ${toSC("slow motion 0.7x")}\n` +
`6. .fast — ${toSC("fast 1.5x")}\n` +
`7. .nightcore — ${toSC("high pitch fast")}\n\n` +
`${toSC("example")}: ${toSC("reply to a song with .bass")}\n` +
`> ${toSC("powered by storm")} 𝐗`
    );
    await sock.sendMessage(chatId, { text }, { quoted: m });
  }
};
