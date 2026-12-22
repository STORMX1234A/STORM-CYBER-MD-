'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "wallpaper2",
  aliases: ["wall"],
  description: "Random wallpaper",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = args.join(' ').trim() || 'nature';
      await react("🖼️");
      const r = await fetch(`https://api.zenzxz.my.id/api/search/wallpaper?query=${encodeURIComponent(input)}`);
      const d = await r.json();
      let url = d?.result?.[0]?.image || d?.result?.[0] || d?.data?.[0]?.image;
      if (!url) url = `https://picsum.photos/1080/1920?random=${Math.floor(Math.random()*1000)}`;
      const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const buf = Buffer.from(await res.arrayBuffer());
      await sock.sendMessage(chatId, { image: buf, caption: `🖼️ ${toSC("wallpaper")}: ${input}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[wallpaper2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("wallpaper2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
