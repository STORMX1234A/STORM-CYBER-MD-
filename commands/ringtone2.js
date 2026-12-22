'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "ringtone2",
  aliases: [],
  description: "Search ringtone",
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
        await sock.sendMessage(chatId, { text: `${toSC("search ringtone")}\n${toSC("example: .ringtone2 iphone")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🎶");
      const r = await fetch(`https://api.zenzxz.my.id/api/search/ringtone?query=${encodeURIComponent(input)}`);
      const d = await r.json();
      let list = d?.result || d?.data || [];
      if (!Array.isArray(list) || !list.length) throw new Error("ringtone not found - try another name");
      let text = `🎶 ${toSC("ringtone search")} - ${input}\n\n`;
      list.slice(0,8).forEach((x,i) => {
        text += `${i+1}. ${x.title || x.name}\n🔗 ${x.link || x.url || ''}\n\n`;
      });
      text += `${toSC("open link to download")}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[ringtone2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("ringtone2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
