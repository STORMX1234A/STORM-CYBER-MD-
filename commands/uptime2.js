'use strict'
import config from '../config.js';
export default {
  name: "uptime2",
  aliases: ["runtime2"],
  description: "Bot uptime",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await react("⏱️");
      const up = process.uptime();
      const d = Math.floor(up / 86400);
      const h = Math.floor(up % 86400 / 3600);
      const min = Math.floor(up % 3600 / 60);
      const s = Math.floor(up % 60);
      const text = `⏱️ ${toSC("bot uptime")}\n\n🕒 ${d}d ${h}h ${min}m ${s}s\n🤖 STORM CYBER MD\n👑 STORM X\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
    } catch (e) {
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("uptime2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
