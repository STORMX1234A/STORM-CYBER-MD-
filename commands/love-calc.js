'use strict'
import config from '../config.js';

export default {
  name: "love-calc",
  aliases: ["lovecalc", "lovecalculator"],
  description: "Love calculator",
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
        await sock.sendMessage(chatId, { text: `${toSC("calculate love")}\n${toSC("example: .love-calc John Mary")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("❤️");
      const parts = input.split(/[\s,]+/).filter(Boolean);
      const p1 = parts[0] || 'You';
      const p2 = parts[1] || 'Crush';
      const seed = (p1+p2).split('').reduce((a,c)=>a+c.charCodeAt(0),0);
      const percent = (seed * 7 + 13) % 101;
      const bar = '❤️'.repeat(Math.floor(percent/20)) + '🤍'.repeat(5 - Math.floor(percent/20));
      const text = `❤️ ${toSC("love calculator")}\n\n${p1} 💘 ${p2}\n\n📊 ${percent}% ${bar}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[love-calc]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("love-calc failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
