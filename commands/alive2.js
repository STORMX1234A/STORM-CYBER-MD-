'use strict'
import config from '../config.js';
export default {
  name: "alive2",
  aliases: [],
  description: "Check if bot is alive",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await react("💚");
      const up = process.uptime();
      const d = Math.floor(up / 86400);
      const h = Math.floor(up % 86400 / 3600);
      const min = Math.floor(up % 3600 / 60);
      const s = Math.floor(up % 60);
      const text = `💚 *STORM CYBER MD IS ALIVE!*\n\n🤖 ${toSC("bot")}: STORM CYBER MD\n👑 ${toSC("owner")}: STORM X\n📶 ${toSC("status")}: ONLINE ✅\n⏱️ ${toSC("uptime")}: ${d}d ${h}h ${min}m ${s}s\n🔧 ${toSC("version")}: v3.0.0\n💾 ${toSC("ram")}: ${(process.memoryUsage().rss / 1024 / 1024).toFixed(2)}MB\n📌 ${toSC("prefix")}: ${config.prefix || '.'}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
    } catch (e) {
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("alive2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
