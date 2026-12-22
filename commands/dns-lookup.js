'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "dns-lookup",
  aliases: ["dns", "dnslookup"],
  description: "DNS lookup",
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
        await sock.sendMessage(chatId, { text: `${toSC("send domain")}\n${toSC("example: .dns-lookup google.com")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔍");
      const r = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(input)}&type=A`);
      const d = await r.json();
      if (!d.Answer) throw new Error("no dns records found");
      const records = d.Answer.map(a => `▸ ${a.data} (TTL: ${a.TTL})`).join('\n');
      const text = `${toSC("dns lookup result")}\n\n🌐 ${toSC("domain")}: ${input}\n\n${records}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[dns-lookup]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("dns-lookup failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
