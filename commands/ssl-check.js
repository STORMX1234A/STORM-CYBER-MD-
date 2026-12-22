'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "ssl-check",
  aliases: ["ssl", "sslcheck"],
  description: "Check SSL certificate",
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
        await sock.sendMessage(chatId, { text: `${toSC("send domain")}\n${toSC("example: .ssl-check google.com")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔒");
      const r = await fetch(`https://api.hackertarget.com/sslcert/?q=${encodeURIComponent(input)}`);
      const txt = await r.text();
      if (!txt || txt.toLowerCase().includes('error')) throw new Error("ssl not found / site has no ssl");
      const text = `${toSC("ssl check result")}\n\n🌐 ${toSC("domain")}: ${input}\n\n${txt.slice(0, 1000)}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[ssl-check]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("ssl-check failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
