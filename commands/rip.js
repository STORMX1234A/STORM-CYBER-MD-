'use strict'
import fetch from 'node-fetch';
import { translateText } from '../lib/translate.js';
import config from '../config.js';

export default {
  name: "rip",
  aliases: ["ripstorm", "rippic"],
  description: "Make rip with words of sorrows",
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

      await react("🕊️");

      const mentioned = m.msg?.contextInfo?.mentionedJid?.[0] || m.mentionedJid?.[0];
      const quotedSender = m.msg?.contextInfo?.participant;
      let target = mentioned || quotedSender || m.sender || m.key?.participant || m.key?.remoteJid;
      if (m.isGroup && !mentioned && !quotedSender) target = m.sender;

      let ppUrl = '';
      try { ppUrl = await sock.profilePictureUrl(target, 'image'); } catch { ppUrl = 'https://i.ibb.co/6N0Rz3Q/default.jpg'; }

      const url = `https://api.ryzumi.vip/api/image/rip?url=${encodeURIComponent(ppUrl)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("api failed");
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf || buf.length === 0) throw new Error("empty image");

      const sorrows = [
        "rest in peace, gone but never forgotten",
        "your memory will live forever in our hearts",
        "heaven gained an angel today",
        "we will miss you forever, rest easy",
        "gone too soon, rest in eternal peace"
      ];
      const pick = sorrows[Math.floor(Math.random() * sorrows.length)];

      await sock.sendMessage(chatId, { image: buf, caption: `${toSC("ʀ.ɪ.ᴘ")}\n\n${toSC(pick)}\n\n> ${toSC("powered by storm")} 𝐗` }, { quoted: m });
      await react("✔️");

    } catch (e) {
      console.log('[rip]', e.message);
      await react("❌");
      const botNum = toNum(sock.user?.id);
      const err = await translateText(`Error: ${e.message}`, botNum).catch(() => `Error: ${e.message}`);
      await sock.sendMessage(chatId, { text: `${toSC("failed to make rip")}\n${err}\n> ${toSC("powered by storm")} 𝐗` }, { quoted: m });
    }
  }
};
