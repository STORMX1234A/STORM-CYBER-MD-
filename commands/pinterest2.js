'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "pinterest2",
  aliases: [],
  description: "Pinterest image search",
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
        await sock.sendMessage(chatId, { text: `${toSC("search pinterest")}\n${toSC("example: .pinterest2 anime girl")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("📌");
      const r = await fetch(`https://api.zenzxz.my.id/api/search/pinterest?query=${encodeURIComponent(input)}`);
      const d = await r.json();
      let url = d?.result?.[0]?.image || d?.result?.[0] || d?.data?.[0]?.image;
      if (!url) {
        // fallback unsplash
        url = `https://source.unsplash.com/800x800/?${encodeURIComponent(input)}`;
      }
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const buf = Buffer.from(await res.arrayBuffer());
      await sock.sendMessage(chatId, { image: buf, caption: `📌 ${toSC("pinterest")}: ${input}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[pinterest2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("pinterest2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
