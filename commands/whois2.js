'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "whois2",
  aliases: [],
  description: "Whois domain lookup",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = (args[0] || '').trim().replace('https://','').replace('http://','').split('/')[0];
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send domain")}\n${toSC("example: .whois2 google.com")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔍");
      const r = await fetch(`https://who-dat.net/api/v1/domain/${encodeURIComponent(input)}`);
      const d = await r.json();
      if (!d || d.error) throw new Error("domain not found");
      const text = `${toSC("whois result")}\n\n` +
        `🌐 ${toSC("domain")}: ${input}\n` +
        `🏢 ${toSC("registrar")}: ${d.registrar || 'unknown'}\n` +
        `📅 ${toSC("created")}: ${d.created_date || 'unknown'}\n` +
        `📅 ${toSC("expires")}: ${d.expiration_date || 'unknown'}\n` +
        `👤 ${toSC("registrant")}: ${d.registrant || 'private'}\n` +
        `🌍 ${toSC("country")}: ${d.registrant_country || 'unknown'}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[whois2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("whois2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
