'use strict'
import fetch from 'node-fetch';
import { translateText } from '../lib/translate.js';
import config from '../config.js';

export default {
  name: "gitstalk",
  aliases: ["githubstalk"],
  description: "Stalk GitHub profile - owner only",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const toNum = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    const chatId = m.chat || m.key?.remoteJid;
    const sender = toNum(m.sender || m.key?.participant || m.key?.remoteJid);
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;

    const owners = config.owner || config.owners || config.ownerNumber || config.ownerNumbers || [];
    const ownerList = Array.isArray(owners) ? owners : [owners];
    const ownerNums = ownerList.map(o => toNum(typeof o === 'object' ? (o.number || o.id || o.jid) : o)).filter(Boolean);
    const botNum = toNum(sock.user?.id);
    if (ownerNums.length > 0 && !ownerNums.includes(sender) && sender !== botNum) {
      await react("🚫");
      await sock.sendMessage(chatId, { text: `${toSC("this command is for owner only")}\n${footer}` }, { quoted: m });
      return;
    }

    try {
      const username = (args[0] || '').replace('@', '').trim();
      if (!username) {
        await react("❌");
        await sock.sendMessage(chatId, { text: `${toSC("send github username")}\n${toSC("example: .gitstalk torvalds")}\n${footer}` }, { quoted: m });
        return;
      }

      await react("🔍");

      const r = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: { 'User-Agent': 'STORM-CYBER-MD' }
      });
      if (r.status === 404) throw new Error("user not found");
      const u = await r.json();

      // Get top repos
      let topRepos = '';
      try {
        const rr = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=stars&per_page=3`, {
          headers: { 'User-Agent': 'STORM-CYBER-MD' }
        });
        const repos = await rr.json();
        if (Array.isArray(repos) && repos.length) {
          topRepos = `\n${toSC("top repos")}:` + repos.map(repo => `\n• ${repo.name} - ⭐ ${repo.stargazers_count} | ${repo.language || 'code'}`).join('');
        }
      } catch {}

      const created = u.created_at ? new Date(u.created_at).toLocaleDateString('en-GB') : 'unknown';
      const text = `${toSC("github stalk")}\n\n` +
        `👤 ${toSC("name")}: ${u.name || u.login}\n` +
        `🆔 ${toSC("username")}: @${u.login}\n` +
        `📝 ${toSC("bio")}: ${u.bio || toSC("no bio")}\n` +
        `🏢 ${toSC("company")}: ${u.company || toSC("none")}\n` +
        `📍 ${toSC("location")}: ${u.location || toSC("unknown")}\n` +
        `🔗 ${toSC("blog")}: ${u.blog || toSC("none")}\n` +
        `👥 ${toSC("followers")}: ${u.followers} | ${toSC("following")}: ${u.following}\n` +
        `📦 ${toSC("repos")}: ${u.public_repos} | ${toSC("gists")}: ${u.public_gists}\n` +
        `📅 ${toSC("joined")}: ${created}\n` +
        `${topRepos}\n` +
        `🔗 https://github.com/${u.login}\n${footer}`;

      // Send with avatar if available
      if (u.avatar_url) {
        try {
          const imgRes = await fetch(u.avatar_url);
          const buf = Buffer.from(await imgRes.arrayBuffer());
          await sock.sendMessage(chatId, { image: buf, caption: text }, { quoted: m });
          await react("✔️");
          return;
        } catch {}
      }

      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");

    } catch (e) {
      console.log('[gitstalk]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("gitstalk failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
