'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "meme2",
  aliases: [],
  description: "Random meme",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await react("😂");
      const r = await fetch('https://meme-api.com/gimme');
      const d = await r.json();
      if (!d.url) throw new Error("meme api failed");
      const res = await fetch(d.url);
      const buf = Buffer.from(await res.arrayBuffer());
      await sock.sendMessage(chatId, { image: buf, caption: `😂 ${toSC("meme")}: ${d.title || ''}\n\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[meme2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("meme2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
