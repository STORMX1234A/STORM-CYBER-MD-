import { translateText } from '../lib/translate.js';
import { getAudioBuffer, runFfmpeg } from '../lib/audiofix.js';
function toSC(s) {
  const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
  return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
}
export default {
  name: "bass",
  aliases: [],
  description: "Audio fix bass",
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const toNum = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    const reply = async (txt) => { try { const t = await translateText(txt, toNum(sock.user?.id)).catch(() => txt); await sock.sendMessage(chatId, { text: t }, { quoted: m }); } catch {} };
    try {
      const res = await getAudioBuffer(m);
      if (res.error) {
        await sock.sendMessage(chatId, { react: { text: "❓", key: m.key } });
        return await reply(`${toSC("reply to an audio / voice / song with")} .bass\n${toSC("type")} .audiofix ${toSC("to see all fixes")}\n> ${toSC("powered by storm")} 𝐗`);
      }
      await sock.sendMessage(chatId, { react: { text: "✔️", key: m.key } });
      const out = await runFfmpeg(res.buffer, "bass=g=20:f=100,volume=1.3");
      await sock.sendMessage(chatId, { audio: out, mimetype: 'audio/mpeg', ptt: false, fileName: 'storm-bass.mp3' }, { quoted: m });
      await sock.sendMessage(chatId, { react: { text: "✔️", key: m.key } });
    } catch (e) {
      console.log('[bass]', e.message);
      await sock.sendMessage(chatId, { react: { text: "❌", key: m.key } });
      await reply(`${toSC("failed")} - ${toSC("make sure ffmpeg is installed")}\n${e.message}\n> ${toSC("powered by storm")} 𝐗`);
    }
  }
};
