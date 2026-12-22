'use strict'
import { RULES } from '../rules.js';
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "voice-ai",
  aliases: ["voiceai", "ai-voice", "speakai"],
  description: "AI voice / TTS",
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
        await sock.sendMessage(chatId, { text: `${toSC("send text to speak")}\n${toSC("example: .voice-ai hello world")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🎙️");
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(input.slice(0,200))}&tl=en&client=tw-ob`;
      const res = await fetch(ttsUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const buf = Buffer.from(await res.arrayBuffer());
      if (!buf.length) throw new Error("voice gen failed");
      await sock.sendMessage(chatId, { audio: buf, mimetype: 'audio/mpeg', ptt: true }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[voice-ai]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("voice-ai failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
