'use strict'
import config from '../config.js';

export default {
  name: "dare2",
  aliases: ["dare"],
  description: "Random dare",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await react("🔥");
      const dares = [
        "Send a voice note singing your favourite song!",
        "Change your profile pic to a funny face for 1 hour!",
        "Text your crush 'hi' right now! Screenshot or it didn't happen!",
        "Do 10 pushups and send a video!",
        "Speak in English only for the next 10 minutes in this group!",
        "Call the last person you chatted with and say 'I love you'!",
        "Dance to any song for 30 seconds and send video!",
        "Let someone in the group choose your next status!",
        "Say 'I am the king/queen of this group' in a voice note!",
        "Eat a spoon of sugar / lemon and record your reaction!",
        "Send your most embarrassing photo in this group!",
        "Imitate your favourite teacher / parent for 30 seconds!"
      ];
      const dare = dares[Math.floor(Math.random()*dares.length)];
      const text = `🔥 ${toSC("dare")}\n\n${dare}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[dare2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("dare2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
