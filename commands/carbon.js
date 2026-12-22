'use strict'
import fetch from 'node-fetch';
import { translateText } from '../lib/translate.js';
import config from '../config.js';

export default {
  name: "carbon",
  aliases: ["carbonstorm", "carboncode"],
  description: "Make carbon code image",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const toNum = (jid) => {
      if (!jid) return '';
      return String(jid).split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => {
      try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {}
    };

    try {
      const botNum = toNum(sock.user?.id);
      const t = async (txt) => { try { return await translateText(txt, botNum); } catch { return txt; } };

      const text = args.join(" ").trim();
      if (!text) {
        await react("❓");
        return await sock.sendMessage(chatId, { text: await t(`${toSC("give me code/text first")}\n${toSC("example")}: .carbon console.log("storm")\n> ${toSC("powered by storm")} 𝐗`) }, { quoted: m });
      }

      await react("💻");

      const url = `https://api.ryzumi.vip/api/image/carbon?code=${encodeURIComponent(text)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("api failed");
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf || buf.length === 0) throw new Error("empty image");

      await sock.sendMessage(chatId, { image: buf, caption: `${toSC("here is your carbon")}\n> ${toSC("powered by storm")} 𝐗` }, { quoted: m });
      await react("✔️");

    } catch (e) {
      console.log('[carbon]', e.message);
      await react("❌");
      const botNum = toNum(sock.user?.id);
      const err = await translateText(`Error: ${e.message}`, botNum).catch(() => `Error: ${e.message}`);
      await sock.sendMessage(chatId, { text: `${toSC("failed to make carbon")}\n${err}\n> ${toSC("powered by storm")} 𝐗` }, { quoted: m });
    }
  }
};
