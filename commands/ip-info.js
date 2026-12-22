'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "ip-info",
  aliases: ["ipinfo", "ip"],
  description: "Get IP info",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const toNum = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = (args[0] || '').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send ip address")}\n${toSC("example: .ip-info 8.8.8.8")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🌐");
      const r = await fetch(`http://ip-api.com/json/${encodeURIComponent(input)}?fields=status,country,countryCode,regionName,city,zip,lat,lon,timezone,isp,org,as,query`);
      const d = await r.json();
      if (d.status !== 'success') throw new Error("invalid ip / not found");
      const text = `${toSC("ip info result")}\n\n` +
        `🌐 ${toSC("ip")}: ${d.query}\n` +
        `🏳️ ${toSC("country")}: ${d.country} (${d.countryCode})\n` +
        `📍 ${toSC("region")}: ${d.regionName}\n` +
        `🏙️ ${toSC("city")}: ${d.city} ${d.zip}\n` +
        `🕒 ${toSC("timezone")}: ${d.timezone}\n` +
        `📡 ${toSC("isp")}: ${d.isp}\n` +
        `🏢 ${toSC("org")}: ${d.org}\n` +
        `🔢 ${toSC("as")}: ${d.as}\n` +
        `📌 ${toSC("location")}: ${d.lat}, ${d.lon}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[ip-info]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("ip-info failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
