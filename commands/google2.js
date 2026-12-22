'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "google2",
  aliases: [],
  description: "Google search",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = args.join(' ').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("what to search")}\n${toSC("example: .google2 who is elon musk")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🔍");
      const r = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(input)}&format=json&no_html=1&skip_disambig=1`);
      const d = await r.json();
      let results = '';
      if (d.AbstractText) results += `📌 ${d.AbstractText}\n🔗 ${d.AbstractURL}\n\n`;
      if (d.RelatedTopics) {
        d.RelatedTopics.slice(0,5).forEach((t,i) => {
          if (t.Text) results += `${i+1}. ${t.Text}\n🔗 ${t.FirstURL}\n\n`;
        });
      }
      if (!results) results = `No direct answer found. Try this link:\nhttps://www.google.com/search?q=${encodeURIComponent(input)}`;
      const text = `🔍 ${toSC("google search")}\n\n❓ ${input}\n\n${results.slice(0,1500)}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[google2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("google2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
