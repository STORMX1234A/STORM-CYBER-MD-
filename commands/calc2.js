'use strict'
import config from '../config.js';
export default {
  name: "calc2",
  aliases: ["calculator2", "math2"],
  description: "Calculator",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = args.join(' ').trim().replace(/x/gi,'*').replace(/÷/g,'/').replace(/,/g,'');
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send math to calculate")}\n${toSC("example: .calc2 20 + 5 * 2")}\n${footer}` }, { quoted: m });
        return;
      }
      if (!/^[0-9+\-*/().% ]+$/.test(input)) throw new Error("only numbers and + - * / ( ) % allowed");
      await react("🧮");
      const result = Function(`"use strict"; return (${input})`)();
      const text = `🧮 ${toSC("calculator")}\n\n📝 ${input} = *${result}*\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("calc2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
