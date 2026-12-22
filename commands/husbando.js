'use strict'
import fetch from 'node-fetch';
import { translateText } from '../lib/translate.js';
import config from '../config.js';

export default {
  name: "husbando",
  aliases: ["husbandostorm", "husbandopic"],
  description: "Send random husbando image - owner only",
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
    const sender = toNum(m.sender || m.key?.participant || m.key?.remoteJid);
    const react = async (emoji) => {
      try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {}
    };
    const footer = `> ${toSC("powered by storm x")}`;

    // owner only
    const owners = config.owner || config.owners || config.ownerNumber || config.ownerNumbers || [];
    const ownerList = Array.isArray(owners) ? owners : [owners];
    const ownerNums = ownerList.map(o => toNum(typeof o === 'object' ? (o.number || o.id || o.jid) : o)).filter(Boolean);
    const botNum = toNum(sock.user?.id);
    if (ownerNums.length > 0 && !ownerNums.includes(sender) && sender !== botNum) {
      await react("🚫");
      await sock.sendMessage(chatId, { text: `${toSC("this command is for owner only")}\n${footer}` }, { quoted: m });
      return;
    }

    try {
      const t = async (txt) => { try { return await translateText(txt, botNum); } catch { return txt; } };

      await react("💙");

      let imgUrl = '';
      try {
        const r1 = await fetch(`https://api.waifu.im/search?included_tags=husbando`);
        const d1 = await r1.json();
        imgUrl = d1?.images?.[0]?.url;
      } catch {}
      if (!imgUrl) {
        const r2 = await fetch(`https://api.waifu.pics/sfw/waifu`);
        const d2 = await r2.json();
        imgUrl = d2.url;
      }
      if (!imgUrl) throw new Error("no image");

      const img = await fetch(imgUrl);
      const buf = Buffer.from(await img.arrayBuffer());
      if (!buf || buf.length === 0) throw new Error("empty image");

      await sock.sendMessage(chatId, { image: buf, caption: `${toSC("here is your husbando")}\n${toSC("handsome husbando for you")}\n${footer}` }, { quoted: m });
      await react("✔️");

    } catch (e) {
      console.log('[husbando]', e.message);
      await react("❌");
      const err = await translateText(`Error: ${e.message}`, botNum).catch(() => `Error: ${e.message}`);
      await sock.sendMessage(chatId, { text: `${toSC("failed to get husbando")}\n${err}\n${footer}` }, { quoted: m });
    }
  }
};
