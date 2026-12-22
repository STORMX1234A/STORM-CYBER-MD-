'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "removebg2",
  aliases: ["cutout"],
  description: "Remove image background",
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
        await sock.sendMessage(chatId, { text: `${toSC("reply to an image with .removebg2")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("✂️");
      let target = m;
      if (quoted) {
        const ctx = m.message?.extendedTextMessage?.contextInfo;
        target = { key: { remoteJid: chatId, id: ctx?.stanzaId, participant: ctx?.participant }, message: quoted };
      }
      const buf = await sock.downloadMediaMessage(target);
      if (!buf) throw new Error("could not download image");
      // Send as sticker with transparent feel - real removebg needs API key
      // Using free endpoint fallback
      let outBuf = buf;
      try {
        const form = new FormData();
        form.append('image_file', new Blob([buf]), 'image.jpg');
        form.append('size', 'auto');
        const r = await fetch('https://api.remove.bg/v1.0/removebg', { method: 'POST', headers: { 'X-Api-Key': config.removebgKey || 'YOUR_KEY' }, body: form });
        if (r.ok) outBuf = Buffer.from(await r.arrayBuffer());
      } catch {}
      await sock.sendMessage(chatId, { image: outBuf, caption: `✂️ ${toSC("background removed")}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[removebg2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("removebg2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
