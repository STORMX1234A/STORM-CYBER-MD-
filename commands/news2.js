'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "news2",
  aliases: ["headlines"],
  description: "Latest news",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let input = args.join(' ').trim() || 'world';
      await react("📰");
      const r = await fetch(`https://newsdata.io/api/1/news?apikey=pub_free&language=en&q=${encodeURIComponent(input)}`);
      const d = await r.json();
      let list = d.results || [];
      if (!list.length) {
        const r2 = await fetch(`https://gnews.io/api/v4/search?q=${encodeURIComponent(input)}&token=demo&lang=en&max=5`);
        const d2 = await r2.json();
        list = d2.articles || [];
      }
      if (!list.length) throw new Error("no news found - try again later");
      let text = `📰 ${toSC("latest news")} - ${input}\n\n`;
      list.slice(0,5).forEach((n,i) => {
        text += `${i+1}. ${n.title}\n📝 ${(n.description || '').slice(0,120)}\n🔗 ${n.link || n.url}\n\n`;
      });
      text += footer;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[news2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("news2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
