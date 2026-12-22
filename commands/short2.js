'use strict'
import fetch from 'node-fetch';
import config from '../config.js';
export default {
  name: "short2",
  aliases: ["shortlink2", "tinyurl2"],
  description: "Shorten link",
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
        await sock.sendMessage(chatId, { text: `${toSC("send link to shorten")}\n${toSC("example: .short2 https://google.com")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔗");
      let url = input.startsWith('http') ? input : 'https://' + input;
      const r = await fetch(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(url)}`);
      const short = (await r.text()).trim();
      if (!short.startsWith('http')) throw new Error("shorten failed");
      const text = `🔗 ${toSC("link shortened")}\n\n📌 ${toSC("original")}: ${url}\n✅ ${toSC("short")}: ${short}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("short2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
