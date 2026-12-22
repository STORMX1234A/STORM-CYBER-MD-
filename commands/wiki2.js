'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "wiki2",
  aliases: [],
  description: "Wikipedia search",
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
        await sock.sendMessage(chatId, { text: `${toSC("search wikipedia")}\n${toSC("example: .wiki2 uganda")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("📚");
      const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(input)}`);
      const d = await r.json();
      if (!d.extract) throw new Error("not found on wikipedia");
      const text = `📚 ${toSC("wikipedia")}\n\n📌 ${d.title}\n\n${d.extract.slice(0,1000)}\n\n🔗 ${d.content_urls?.desktop?.page || ''}\n${footer}`;
      if (d.thumbnail?.source) {
        const res = await fetch(d.thumbnail.source);
        const buf = Buffer.from(await res.arrayBuffer());
        await sock.sendMessage(chatId, { image: buf, caption: text }, { quoted: m });
      } else {
        await sock.sendMessage(chatId, { text }, { quoted: m });
      }
      await react("✔️");
    } catch (e) {
      console.log('[wiki2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("wiki2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
