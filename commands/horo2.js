'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "horo2",
  aliases: ["horo", "zodiac"],
  description: "Horoscope",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = (args[0] || '').trim().toLowerCase();
      const signs = ['aries','taurus','gemini','cancer','leo','virgo','libra','scorpio','sagittarius','capricorn','aquarius','pisces'];
      if (!input || !signs.includes(input)) {
        await sock.sendMessage(chatId, { text: `${toSC("send your zodiac sign")}\n${toSC("example: .horo2 leo")}\n${toSC("signs: aries, taurus, gemini, cancer, leo, virgo, libra, scorpio, sagittarius, capricorn, aquarius, pisces")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔮");
      const emojis = { aries:'♈', taurus:'♉', gemini:'♊', cancer:'♋', leo:'♌', virgo:'♍', libra:'♎', scorpio:'♏', sagittarius:'♐', capricorn:'♑', aquarius:'♒', pisces:'♓' };
      let horo = '';
      try {
        const r = await fetch(`https://api.zenzxz.my.id/api/fun/horoscope?sign=${input}`);
        const d = await r.json();
        horo = d?.result || d?.horoscope || d?.data || '';
      } catch {}
      if (!horo) {
        const fallbacks = [
          "Today is your lucky day! Something good is coming. Stay positive and be kind to everyone.",
          "Focus on your goals today. Someone is watching your hard work and will reward you soon.",
          "Love is in the air! Be open to new people. Money is coming, be patient.",
          "Take a break today, you deserve it. Your energy will attract good things.",
          "Be careful with your words today. A small mistake can become big. Stay calm."
        ];
        horo = fallbacks[Math.floor(Math.random()*fallbacks.length)];
      }
      const lucky = Math.floor(Math.random()*100)+1;
      const text = `🔮 ${emojis[input]} ${toSC("horoscope")} - ${input.toUpperCase()}\n\n${horo}\n\n🍀 ${toSC("lucky number")}: ${lucky}\n❤️ ${toSC("lucky color")}: ${['Red','Blue','Green','Gold','Purple','Pink'][Math.floor(Math.random()*6)]}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[horo2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("horo2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
