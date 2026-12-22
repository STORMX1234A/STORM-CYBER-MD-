'use strict'
import config from '../config.js';

export default {
  name: "truth2",
  aliases: ["truth"],
  description: "Random truth question",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await react("🤔");
      const truths = [
        "Who is your current crush? Name them!",
        "What is the most embarrassing thing you have ever done?",
        "Have you ever stalked your ex on social media? Be honest!",
        "What is your biggest secret that nobody knows?",
        "Who in this group do you like the most?",
        "Have you ever lied to your parents? What about?",
        "What is the dumbest thing you have ever done for love?",
        "Have you ever cheated in an exam?",
        "What is one thing you would change about yourself?",
        "Who was your first crush?",
        "Have you ever cried because of a movie? Which one?",
        "What is your biggest fear?"
      ];
      const q = truths[Math.floor(Math.random()*truths.length)];
      const text = `🤔 ${toSC("truth")}\n\n${q}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[truth2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("truth2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
