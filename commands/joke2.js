'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "joke2",
  aliases: ["funny"],
  description: "Random joke",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      await react("😂");
      const jokes = [
        "Why did the phone go to therapy? It had too many missed calls!",
        "My WiFi went down for 5 minutes today. So I had to talk to my family. They seem like nice people.",
        "Why do programmers prefer dark mode? Because light attracts bugs!",
        "I told my computer I needed a break. Now it won't stop sending me KitKat ads.",
        "Why did the chicken cross the road? To get to the other side... of your WiFi!",
        "Ugandan joke: My boda guy said 'we are almost there' - that was 1 hour ago!",
        "Why is the math book sad? It has too many problems.",
        "What do you call a fish without eyes? A fsh!",
        "Why did the scarecrow win an award? He was outstanding in his field!",
        "My password is 'incorrect' so when I forget it, the computer says 'your password is incorrect'!"
      ];
      let joke = jokes[Math.floor(Math.random()*jokes.length)];
      try {
        const r = await fetch('https://v2.jokeapi.dev/joke/Any?safe-mode&type=single');
        const d = await r.json();
        if (d.joke) joke = d.joke;
      } catch {}
      const text = `😂 ${toSC("joke")}\n\n${joke}\n\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[joke2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("joke2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
