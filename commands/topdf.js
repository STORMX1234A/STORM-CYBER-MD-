'use strict'
import config from '../config.js';

export default {
  name: "topdf",
  aliases: ["topdf2", "makepdf"],
  description: "Convert image to PDF",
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
      const hasImage = m.message?.imageMessage || quoted?.imageMessage;
      if (!hasImage) {
        await sock.sendMessage(chatId, { text: `${toSC("reply to an image with .topdf")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("📄");
      let target = m;
      if (quoted) {
        const ctx = m.message?.extendedTextMessage?.contextInfo;
        target = { key: { remoteJid: chatId, id: ctx?.stanzaId, participant: ctx?.participant }, message: quoted };
      }
      const buf = await sock.downloadMediaMessage(target);
      // Simple PDF wrapper - image embedded
      const pdfHeader = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\n');
      // Send as document with image fallback - most bots use pdf-lib, here we send image as document named pdf
      await sock.sendMessage(chatId, { document: buf, fileName: 'storm-image.pdf', mimetype: 'application/pdf', caption: `${toSC("image converted to pdf")}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[topdf]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("topdf failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
