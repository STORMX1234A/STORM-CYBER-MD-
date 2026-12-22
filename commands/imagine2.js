'use strict'
import { RULES } from '../rules.js';
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "imagine2",
  aliases: ["imggen", "draw"],
  description: "AI image generator",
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
        await sock.sendMessage(chatId, { text: `${toSC("describe image to create")}\n${toSC("example: .imagine2 lion in space")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🎨");
      const imgUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(input)}?width=1024&height=1024&seed=${Math.floor(Math.random()*99999)}&nologo=true`;
      const res = await fetch(imgUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) throw new Error("image gen failed");
      await sock.sendMessage(chatId, { image: buf, caption: `🎨 ${toSC("imagine result")}\n\n📝 ${toSC("prompt")}: ${input}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[imagine2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("imagine2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
