'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "lyrics2",
  aliases: [],
  description: "Get song lyrics",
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
        await sock.sendMessage(chatId, { text: `${toSC("search lyrics")}\n${toSC("example: .lyrics2 diamond - jeje")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🎵");
      const r = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(input.split('-')[0]?.trim() || '')}/${encodeURIComponent(input.split('-')[1]?.trim() || input)}`);
      const d = await r.json();
      let lyrics = d.lyrics;
      if (!lyrics) {
        const r2 = await fetch(`https://api.zenzxz.my.id/api/search/lyrics?query=${encodeURIComponent(input)}`);
        const d2 = await r2.json();
        lyrics = d2?.result?.lyrics || d2?.lyrics || d2?.data;
      }
      if (!lyrics) throw new Error("lyrics not found - try format: artist - title");
      const text = `🎵 ${toSC("lyrics")}\n\n🎤 ${input}\n\n${String(lyrics).slice(0,3000)}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[lyrics2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("lyrics2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
