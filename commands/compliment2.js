'use strict'
import config from '../config.js';

export default {
  name: "compliment2",
  aliases: [],
  description: "Give compliment",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let target = args.join(' ').trim() || 'you';
      await react("🥰");
      const comps = [
        `${target}, your smile can light up the whole group! 😊`,
        `${target}, you have the best vibes here, no lie! ✨`,
        `${target}, you are smarter than you think, keep going! 💪`,
        `${target}, your heart is pure gold! 💛`,
        `${target}, everyone is lucky to have you in this group! ❤️`,
        `${target}, your energy is contagious in a good way! 🔥`,
        `${target}, you make even boring days fun! 🎉`,
        `${target}, you are a whole vibe, period! 💅`,
        `${target}, your future is so bright, I need shades! 😎`,
        `${target}, you are truly one of a kind! 🌟`
      ];
      const c = comps[Math.floor(Math.random()*comps.length)];
      const text = `🥰 ${toSC("compliment")}\n\n${c}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[compliment2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("compliment2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
