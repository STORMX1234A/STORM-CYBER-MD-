'use strict'
import config from '../config.js';

export default {
  name: "8ball2",
  aliases: ["askball"],
  description: "Magic 8 ball",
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
        await sock.sendMessage(chatId, { text: `${toSC("ask a yes/no question")}\n${toSC("example: .8ball2 will i pass my exams")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🎱");
      const ans = ["Yes, definitely! ✅","Without a doubt! 💯","Yes! Go for it! 🔥","Most likely! 👍","Signs point to yes! ✨","Ask again later... 🤔","Cannot predict now... 🌫️","Don't count on it... 😅","My reply is no! ❌","Very doubtful! 🙅","Nope, forget it! 😂","It is certain! 🎯"];
      const pick = ans[Math.floor(Math.random()*ans.length)];
      const text = `🎱 ${toSC("magic 8 ball")}\n\n❓ ${toSC("question")}: ${input}\n🎯 ${toSC("answer")}: ${pick}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[8ball2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("8ball2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
