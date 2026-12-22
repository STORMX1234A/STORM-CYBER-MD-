'use strict'
import config from '../config.js';

export default {
  name: "ship2",
  aliases: ["lovematch"],
  description: "Ship two people",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = args.join(' ').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("ship two people")}\n${toSC("example: .ship2 John Mary")}\n${toSC("or tag 2 people")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("💘");
      const parts = input.split(/[\s,]+/).filter(Boolean);
      const p1 = parts[0] || 'You';
      const p2 = parts[1] || 'Your Crush';
      const percent = Math.floor(Math.random()*101);
      const bar = '█'.repeat(Math.floor(percent/10)) + '░'.repeat(10 - Math.floor(percent/10));
      let msg = percent > 90 ? 'PERFECT MATCH! Get married already! 💍' : percent > 70 ? 'Strong love! This can work! ❤️' : percent > 50 ? 'There is something there... 👀' : percent > 30 ? 'Friendzone loading... 😅' : 'No hope, just friends! 😂';
      const text = `💘 ${toSC("ship result")}\n\n💑 ${p1} ❤️ ${p2}\n\n📊 ${percent}% [${bar}]\n💬 ${msg}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[ship2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("ship2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
