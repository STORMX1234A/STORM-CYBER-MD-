'use strict'
import config from '../config.js';
export default {
  name: "countdown",
  aliases: ["count", "timer"],
  description: "Countdown timer",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = parseInt(args[0]) || 10;
      if (input < 1) input = 5;
      if (input > 30) input = 30;
      await react("⏳");
      await sock.sendMessage(chatId, { text: `⏳ ${toSC("countdown starting")} - ${input}...` }, { quoted: m });
      for (let i = input; i > 0; i--) {
        await new Promise(r => setTimeout(r, 1000));
        // FIXED: Baileys can't edit, so send only at 5,3,1 to avoid spam
        if (i <= 5 || i === 10 || i === 20 || i === 30) {
          await sock.sendMessage(chatId, { text: `⏳ ${i}...` });
        }
      }
      await sock.sendMessage(chatId, { text: `🎉 ${toSC("time up!")}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("countdown failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
