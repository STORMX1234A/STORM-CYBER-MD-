'use strict'
import config from '../config.js';

export default {
  name: "roast2",
  aliases: ["roast", "insult"],
  description: "Funny roast",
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
      await react("🔥");
      const roasts = [
        `${target}, your WiFi is faster than your brain!`,
        `${target}, you are so slow, even your shadow left you!`,
        `${target}, if laziness was a job, you'd be CEO!`,
        `${target}, your phone has more brain than you!`,
        `${target}, you bring everyone so much joy... when you leave the group!`,
        `${target}, you are like a cloud - when you disappear, the day gets brighter!`,
        `${target}, your data is finished but your jokes are still not loading!`,
        `${target}, you are the reason the group is on mute!`,
        `${target}, even Google can't find your brain!`,
        `${target}, you are proof that even 2G can still survive in 2026!`
      ];
      const roast = roasts[Math.floor(Math.random()*roasts.length)];
      const text = `🔥 ${toSC("roast")}\n\n${roast}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[roast2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("roast2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
