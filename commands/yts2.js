'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "yts2",
  aliases: [],
  description: "YouTube search",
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
        await sock.sendMessage(chatId, { text: `${toSC("search youtube")}\n${toSC("example: .yts2 diamond platnumz")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("▶️");
      const r = await fetch(`https://api.zenzxz.my.id/api/search/youtube?query=${encodeURIComponent(input)}`);
      const d = await r.json();
      let list = d?.result || d?.data || [];
      let text = `▶️ ${toSC("youtube search")}\n\n🔍 ${input}\n\n`;
      if (Array.isArray(list) && list.length) {
        list.slice(0,8).forEach((v,i) => {
          text += `${i+1}. ${v.title || v.name || 'Untitled'}\n📺 ${v.channel || v.author || ''} | ⏱️ ${v.duration || v.time || ''}\n🔗 https://youtu.be/${v.id || v.videoId || ''}\n\n`;
        });
      } else {
        text += `1. Search on YouTube:\n🔗 https://www.youtube.com/results?search_query=${encodeURIComponent(input)}\n\nUse .play3 <name> to download audio\n`;
      }
      text += footer;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[yts2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("yts2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
