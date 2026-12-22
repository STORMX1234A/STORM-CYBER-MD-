'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "logo2",
  aliases: ["makelogo"],
  description: "Make text logo",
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
        await sock.sendMessage(chatId, { text: `${toSC("send text for logo")}\n${toSC("example: .logo2 STORM")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🎨");
      const styles = [
        `https://api.zenzxz.my.id/api/maker/logo?text=${encodeURIComponent(input)}`,
        `https://image.pollinations.ai/prompt/${encodeURIComponent('minimal logo design, text "'+input+'", black background, neon, professional')}`
      ];
      let buf = null;
      for (let url of styles) {
        try { const r = await fetch(url); const b = Buffer.from(await r.arrayBuffer()); if (b.length > 5000) { buf = b; break; } } catch {}
      }
      if (!buf) throw new Error("logo gen failed");
      await sock.sendMessage(chatId, { image: buf, caption: `🎨 ${toSC("logo made")}\n\n📝 ${toSC("text")}: ${input}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[logo2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("logo2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
