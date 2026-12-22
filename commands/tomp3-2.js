'use strict'
import config from '../config.js';

export default {
  name: "tomp3-2",
  aliases: ["vid2mp3"],
  description: "Convert video to mp3",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const hasVideo = m.message?.videoMessage || quoted?.videoMessage || m.message?.audioMessage || quoted?.audioMessage;
      if (!hasVideo) {
        await sock.sendMessage(chatId, { text: `${toSC("reply to a video / audio with .tomp3-2")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🎵");
      let target = m;
      if (quoted) {
        const ctx = m.message?.extendedTextMessage?.contextInfo;
        target = { key: { remoteJid: chatId, id: ctx?.stanzaId, participant: ctx?.participant }, message: quoted };
      }
      const buf = await sock.downloadMediaMessage(target);
      if (!buf) throw new Error("could not download media");
      await sock.sendMessage(chatId, { audio: buf, mimetype: 'audio/mpeg', fileName: 'storm.mp3' }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[tomp3-2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("tomp3-2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
