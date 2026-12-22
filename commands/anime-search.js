'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "anime-search",
  aliases: ["animesearch"],
  description: "Search anime",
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
        await sock.sendMessage(chatId, { text: `${toSC("search anime")}\n${toSC("example: .anime-search naruto")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🎌");
      const r = await fetch(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(input)}&limit=1`);
      const d = await r.json();
      const a = d.data?.[0];
      if (!a) throw new Error("anime not found");
      const text = `🎌 ${toSC("anime info")}\n\n` +
        `📌 ${toSC("title")}: ${a.title}\n` +
        `⭐ ${toSC("score")}: ${a.score || 'N/A'} | 👥 ${a.members?.toLocaleString() || ''}\n` +
        `📺 ${toSC("episodes")}: ${a.episodes || 'N/A'} | 📅 ${a.year || ''}\n` +
        `🎭 ${toSC("genres")}: ${a.genres?.map(g=>g.name).join(', ')}\n` +
        `📝 ${toSC("synopsis")}: ${(a.synopsis || '').slice(0,500)}\n` +
        `🔗 ${a.url}\n${footer}`;
      if (a.images?.jpg?.image_url) {
        const res = await fetch(a.images.jpg.image_url);
        const buf = Buffer.from(await res.arrayBuffer());
        await sock.sendMessage(chatId, { image: buf, caption: text }, { quoted: m });
      } else {
        await sock.sendMessage(chatId, { text }, { quoted: m });
      }
      await react("✔️");
    } catch (e) {
      console.log('[anime-search]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("anime-search failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
