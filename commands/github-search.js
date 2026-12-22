'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "github-search",
  aliases: ["gitsearch"],
  description: "Search GitHub user / repo",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = (args[0] || '').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("search github user")}\n${toSC("example: .github-search stormx")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("💻");
      const r = await fetch(`https://api.github.com/users/${encodeURIComponent(input)}`, { headers: { 'User-Agent': 'Storm-MD' } });
      const d = await r.json();
      if (d.message === 'Not Found') throw new Error("github user not found");
      const text = `💻 ${toSC("github profile")}\n\n` +
        `👤 ${toSC("name")}: ${d.name || d.login}\n` +
        `🆔 ${toSC("username")}: @${d.login}\n` +
        `📝 ${toSC("bio")}: ${d.bio || 'no bio'}\n` +
        `📍 ${toSC("location")}: ${d.location || 'unknown'}\n` +
        `📦 ${toSC("repos")}: ${d.public_repos} | 👥 ${toSC("followers")}: ${d.followers} | 👣 ${toSC("following")}: ${d.following}\n` +
        `📅 ${toSC("joined")}: ${new Date(d.created_at).toDateString()}\n` +
        `🔗 ${d.html_url}\n${footer}`;
      if (d.avatar_url) {
        const res = await fetch(d.avatar_url);
        const buf = Buffer.from(await res.arrayBuffer());
        await sock.sendMessage(chatId, { image: buf, caption: text }, { quoted: m });
      } else {
        await sock.sendMessage(chatId, { text }, { quoted: m });
      }
      await react("✔️");
    } catch (e) {
      console.log('[github-search]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("github-search failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
