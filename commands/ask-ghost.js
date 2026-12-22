'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "ask-ghost",
  aliases: ["askghost", "ghost", "ask"],
  description: "Ask Ghost AI",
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
        await sock.sendMessage(chatId, { text: `${toSC("ask ghost anything")}\n${toSC("example: .ask-ghost best business in uganda")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("👻");
      const prompt = `You are Ghost, the smart AI inside Storm Cyber MD. Answer clearly, helpfully, in simple English. Question: ${input}`;
      const r = await fetch(`https://api.zenzxz.my.id/api/ai/gpt4?text=${encodeURIComponent(prompt)}`);
      const d = await r.json();
      const ans = d?.result || d?.answer || d?.response || d?.data;
      if (!ans) throw new Error("ghost not responding");
      const text = `👻 ${toSC("ghost says")}\n\n${ans}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[ask-ghost]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("ask-ghost failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
