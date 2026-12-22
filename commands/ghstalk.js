'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "ghstalk",
  aliases: ["ghstalkstorm", "github", "gh"],
  description: "Stalk GitHub user - owner only",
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
      const username = (args[0] || '').trim().replace('@', '').replace('https://github.com/', '').split('/')[0];
      if (!username) {
        await sock.sendMessage(chatId, { text: `${toSC("send github username")}\n${toSC("example: .ghstalk torvalds")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🐙");

      const r = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: { 'User-Agent': 'STORM-CYBER-MD' }
      });
      if (!r.ok) throw new Error("user not found");
      const d = await r.json();

      // top repos
      let topRepos = 'none';
      try {
        const rr = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=stars&per_page=3`, {
          headers: { 'User-Agent': 'STORM-CYBER-MD' }
        });
        const repos = await rr.json();
        if (Array.isArray(repos) && repos.length) {
          topRepos = repos.map(x => `• ${x.name} - ⭐ ${x.stargazers_count} | 🍴 ${x.forks_count}`).join('\n');
        }
      } catch {}

      const created = d.created_at ? new Date(d.created_at).toLocaleDateString('en-GB') : 'unknown';
      const updated = d.updated_at ? new Date(d.updated_at).toLocaleDateString('en-GB') : 'unknown';

      const text = `${toSC("gh stalk result")}\n\n` +
        `🐙 ${toSC("username")}: ${d.login}\n` +
        `👤 ${toSC("name")}: ${d.name || 'none'}\n` +
        `📝 ${toSC("bio")}: ${d.bio || 'no bio'}\n` +
        `🆔 ${toSC("id")}: ${d.id}\n` +
        `🏢 ${toSC("company")}: ${d.company || 'none'}\n` +
        `📍 ${toSC("location")}: ${d.location || 'none'}\n` +
        `🔗 ${toSC("blog")}: ${d.blog || 'none'}\n` +
        `📧 ${toSC("email")}: ${d.email || 'hidden'}\n` +
        `🐦 ${toSC("twitter")}: ${d.twitter_username ? '@' + d.twitter_username : 'none'}\n` +
        `👥 ${toSC("followers")}: ${Number(d.followers || 0).toLocaleString()}\n` +
        `👣 ${toSC("following")}: ${Number(d.following || 0).toLocaleString()}\n` +
        `📦 ${toSC("public repos")}: ${d.public_repos}\n` +
        `📂 ${toSC("public gists")}: ${d.public_gists}\n` +
        `📅 ${toSC("created")}: ${created}\n` +
        `🔄 ${toSC("updated")}: ${updated}\n` +
        `⭐ ${toSC("top repos")}:\n${topRepos}\n` +
        `🔗 ${toSC("link")}: ${d.html_url}\n${footer}`;

      if (d.avatar_url) {
        const res = await fetch(d.avatar_url);
        const buf = Buffer.from(await res.arrayBuffer());
        await sock.sendMessage(chatId, { image: buf, caption: text }, { quoted: m });
      } else {
        await sock.sendMessage(chatId, { text }, { quoted: m });
      }
      await react("✔️");

    } catch (e) {
      console.log('[ghstalk]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("ghstalk failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
