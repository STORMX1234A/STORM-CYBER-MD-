'use strict'
import config from '../config.js';

export default {
  name: "pass-gen",
  aliases: ["passgen", "genpass", "passwordgen"],
  description: "Generate strong password",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let len = parseInt(args[0]) || 16;
      if (len < 8) len = 8;
      if (len > 64) len = 64;
      await react("🔑");
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*_-+=";
      let pass = "";
      for (let i = 0; i < len; i++) pass += chars[Math.floor(Math.random() * chars.length)];
      const text = `${toSC("password generated")}\n\n🔑 ${toSC("password")}: \`${pass}\`\n📏 ${toSC("length")}: ${len}\n⚠️ ${toSC("do not share this password")}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[pass-gen]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("pass-gen failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
