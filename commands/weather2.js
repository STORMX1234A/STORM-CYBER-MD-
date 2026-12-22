'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "weather2",
  aliases: [],
  description: "Weather info",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = args.join(' ').trim() || 'Kasese';
      await react("🌤️");
      const r = await fetch(`https://wttr.in/${encodeURIComponent(input)}?format=j1`);
      const d = await r.json();
      const cur = d.current_condition?.[0];
      const area = d.nearest_area?.[0];
      if (!cur) throw new Error("weather not found");
      const text = `🌤️ ${toSC("weather")}\n\n` +
        `📍 ${toSC("location")}: ${area?.areaName?.[0]?.value || input}, ${area?.country?.[0]?.value || ''}\n` +
        `🌡️ ${toSC("temp")}: ${cur.temp_C}°C / ${cur.temp_F}°F\n` +
        `☁️ ${toSC("condition")}: ${cur.weatherDesc?.[0]?.value}\n` +
        `💧 ${toSC("humidity")}: ${cur.humidity}%\n` +
        `💨 ${toSC("wind")}: ${cur.windspeedKmph} km/h ${cur.winddir16Point}\n` +
        `👁️ ${toSC("visibility")}: ${cur.visibility} km\n` +
        `🌞 ${toSC("feels like")}: ${cur.FeelsLikeC}°C\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[weather2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("weather2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
