'use strict'
import fetch from 'node-fetch';
import config from '../config.js';
export default {
  name: "qr2",
  aliases: ["qrcode2", "makeqr2"],
  description: "Generate QR code",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = args.join(' ').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send text / link for qr")}\n${toSC("example: .qr2 https://google.com")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("📷");
      const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=512x512&data=${encodeURIComponent(input)}`;
      const res = await fetch(qrUrl);
      const buf = Buffer.from(await res.arrayBuffer());
      await sock.sendMessage(chatId, { image: buf, caption: `📷 ${toSC("qr code")}\n\n📝 ${input}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("qr2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
