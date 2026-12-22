'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "movie",
  aliases: ["movies", "film", "moviedl"],
  description: "Search movie info",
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
        await sock.sendMessage(chatId, { text: `${toSC("search movie")}\n${toSC("example: .movie avengers")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🎬");
      const r = await fetch(`https://www.omdbapi.com/?t=${encodeURIComponent(input)}&apikey=trilogy`);
      const d = await r.json();
      if (d.Response === 'False') throw new Error("movie not found");
      const text = `🎬 ${toSC("movie info")}\n\n` +
        `🎞️ ${toSC("title")}: ${d.Title}\n` +
        `📅 ${toSC("year")}: ${d.Year} | ⏱️ ${d.Runtime}\n` +
        `🎭 ${toSC("genre")}: ${d.Genre}\n` +
        `⭐ ${toSC("rating")}: ${d.imdbRating}/10 (${d.imdbVotes} votes)\n` +
        `🎬 ${toSC("director")}: ${d.Director}\n` +
        `👥 ${toSC("actors")}: ${d.Actors}\n` +
        `🌍 ${toSC("language")}: ${d.Language}\n` +
        `🏆 ${toSC("awards")}: ${d.Awards}\n` +
        `📝 ${toSC("plot")}: ${d.Plot}\n${footer}`;
      if (d.Poster && d.Poster !== 'N/A') {
        const res = await fetch(d.Poster);
        const buf = Buffer.from(await res.arrayBuffer());
        await sock.sendMessage(chatId, { image: buf, caption: text }, { quoted: m });
      } else {
        await sock.sendMessage(chatId, { text }, { quoted: m });
      }
      await react("✔️");
    } catch (e) {
      console.log('[movie]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("movie failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
