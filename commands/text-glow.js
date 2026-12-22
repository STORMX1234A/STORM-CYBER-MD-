'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "text-glow",
  aliases: ["textglow", "glowtext", "glow"],
  description: "Glow text image",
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
        await sock.sendMessage(chatId, { text: `${toSC("send text for glow")}\n${toSC("example: .text-glow STORM")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("✨");
      const imgUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent('glowing neon text "'+input+'" on black background, bright glow effect')}`;
      const res = await fetch(imgUrl);
      const buf = Buffer.from(await res.arrayBuffer());
      await sock.sendMessage(chatId, { image: buf, caption: `✨ ${toSC("glow text")}\n\n📝 ${input}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[text-glow]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("text-glow failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
