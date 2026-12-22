'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "summary2",
  aliases: [],
  description: "Summarize text",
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
      const quoted = m.quoted?.text || m.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation || '';
      if (!input && quoted) input = quoted;
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send long text to summarize")}\n${toSC("example: .summary2 your long text here")}\n${toSC("or reply to a message with .summary2")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("📝");
      const prompt = `Summarize this text in short, clear points, keep main ideas only:\n\n${input.slice(0,3000)}`;
      const r = await fetch(`https://api.zenzxz.my.id/api/ai/gpt4?text=${encodeURIComponent(prompt)}`);
      const d = await r.json();
      const ans = d?.result || d?.answer || d?.response || d?.data;
      if (!ans) throw new Error("summary ai not responding");
      const text = `📝 ${toSC("summary")}\n\n${ans}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[summary2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("summary2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
