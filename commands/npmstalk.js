'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "npmstalk",
  aliases: ["npmstalkstorm", "npm", "npminfo", "npmpkg"],
  description: "Stalk npm package info - owner only",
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
      const pkg = (args[0] || '').trim().toLowerCase();
      if (!pkg) {
        await sock.sendMessage(chatId, { text: `${toSC("send npm package name")}\n${toSC("example: .npmstalk baileys")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("📦");

      const r = await fetch(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`);
      if (!r.ok) throw new Error("package not found");
      const d = await r.json();

      const latest = d['dist-tags']?.latest || 'unknown';
      const v = d.versions?.[latest] || {};
      const time = d.time?.[latest] || d.time?.created || '';
      const date = time ? new Date(time).toLocaleDateString('en-GB') : 'unknown';
      const created = d.time?.created ? new Date(d.time.created).toLocaleDateString('en-GB') : 'unknown';
      const deps = v.dependencies ? Object.keys(v.dependencies).length : 0;
      const maintainers = (d.maintainers || []).map(x => x.name).join(', ') || 'unknown';
      const author = v.author?.name || v.author || 'unknown';
      const license = v.license || 'unknown';
      const homepage = v.homepage || `https://www.npmjs.com/package/${pkg}`;
      const desc = v.description || d.description || 'no description';
      const keywords = (v.keywords || []).slice(0, 8).join(', ') || 'none';

      // downloads last week
      let downloads = 'unknown';
      try {
        const dr = await fetch(`https://api.npmjs.org/downloads/point/last-week/${encodeURIComponent(pkg)}`);
        const dd = await dr.json();
        downloads = dd.downloads?.toLocaleString() || 'unknown';
      } catch {}

      const text = `${toSC("npm stalk result")}\n\n` +
        `📦 ${toSC("package")}: ${pkg}\n` +
        `📝 ${toSC("desc")}: ${desc}\n` +
        `🔖 ${toSC("version")}: ${latest}\n` +
        `📅 ${toSC("updated")}: ${date}\n` +
        `🆕 ${toSC("created")}: ${created}\n` +
        `👤 ${toSC("author")}: ${author}\n` +
        `👥 ${toSC("maintainers")}: ${maintainers}\n` +
        `📜 ${toSC("license")}: ${license}\n` +
        `📥 ${toSC("downloads / week")}: ${downloads}\n` +
        `📦 ${toSC("dependencies")}: ${deps}\n` +
        `🏷️ ${toSC("keywords")}: ${keywords}\n` +
        `🔗 ${toSC("link")}: ${homepage}\n` +
        `💻 ${toSC("install")}: npm i ${pkg}\n${footer}`;

      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");

    } catch (e) {
      console.log('[npmstalk]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("npmstalk failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
