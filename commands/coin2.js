'use strict'
import config from '../config.js';

export default {
  name: "coin2",
  aliases: ["coin"],
  description: "Flip coin",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await react("🪙");
      const side = Math.random() > 0.5 ? 'HEADS 👑' : 'TAILS 🪙';
      const text = `🪙 ${toSC("coin flip")}\n\n${side}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[coin2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("coin2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
