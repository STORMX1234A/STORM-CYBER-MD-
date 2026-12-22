'use strict'
import fetch from 'node-fetch';
import config from '../config.js';

export default {
  name: "translate3",
  aliases: [],
  description: "Translate text",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let lang = (args[0] || '').trim().toLowerCase();
      let input = args.slice(1).join(' ').trim();
      if (!lang || !input) {
        await sock.sendMessage(chatId, { text: `${toSC("translate text")}\n${toSC("example: .translate3 french hello how are you")}\n${toSC("example: .translate3 luganda hello")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("🌍");
      const map = { english:'en', french:'fr', spanish:'es', german:'de', arabic:'ar', chinese:'zh', hindi:'hi', swahili:'sw', luganda:'lg', kinyarwanda:'rw', runyankole:'nyn', lusoga:'xog', acholi:'ach', ateso:'teo', lugbara:'lgg', portuguese:'pt', italian:'it', turkish:'tr', russian:'ru', japanese:'ja', korean:'ko' };
      const code = map[lang] || lang;
      const r = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${code}&dt=t&q=${encodeURIComponent(input)}`);
      const d = await r.json();
      const translated = d?.[0]?.map(x => x[0]).join('') || '';
      if (!translated) throw new Error("translation failed");
      const text = `🌍 ${toSC("translation")}\n\n📝 ${toSC("from")}: ${input}\n✅ ${toSC("to")} (${lang}): ${translated}\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[translate3]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("translate3 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
