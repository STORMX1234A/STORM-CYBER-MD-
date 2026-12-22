'use strict'
import fetch from 'node-fetch';
import { translateText } from '../lib/translate.js';
import config from '../config.js';

export default {
  name: "walaanime",
  aliases: ["wala", "animewall", "anipic"],
  description: "Anime wallpapers - owner only",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const toNum = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    const chatId = m.chat || m.key?.remoteJid;
    const sender = toNum(m.sender || m.key?.participant || m.key?.remoteJid);
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;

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
      const query = args.join(' ').trim().toLowerCase();

      if (!query || query === 'list' || query === 'help') {
        await sock.sendMessage(chatId, { text: `${toSC("walaanime styles")}\n• ${toSC("walaanime waifu")}\n• ${toSC("walaanime neko")}\n• ${toSC("walaanime shinobu")}\n• ${toSC("walaanime megumin")}\n• ${toSC("walaanime random")}\n• ${toSC("walaanime <name>")}\n${toSC("example: .walaanime gojo")}\n${footer}` }, { quoted: m });
        return;
      }

      await react("🎌");

      let imgUrl = '';
      let title = query;

      // 1. Try waifu.pics for categories
      const cats = ['waifu','neko','shinobu','megumin','bully','cuddle','cry','hug','awoo','kiss','lick','pat','smug','bonk','yeet','blush','smile','wave','highfive','nom','bite','glomp','slap','kill','kick','happy','wink','poke','dance','cringe'];
      if (cats.includes(query) || query === 'random') {
        const cat = query === 'random' ? cats[Math.floor(Math.random() * cats.length)] : query;
        try {
          const r = await fetch(`https://api.waifu.pics/sfw/${cat}`);
          const d = await r.json();
          imgUrl = d.url || '';
          title = cat;
        } catch {}
      }

      // 2. Try waifu.im search by tag
      if (!imgUrl) {
        try {
          const r = await fetch(`https://api.waifu.im/search?included_tags=${encodeURIComponent(query)}&height=>=600`);
          const d = await r.json();
          imgUrl = d.images?.[0]?.url || '';
        } catch {}
      }

      // 3. Fallback - random waifu
      if (!imgUrl) {
        const r = await fetch('https://api.waifu.pics/sfw/waifu');
        const d = await r.json();
        imgUrl = d.url || '';
      }

      if (!imgUrl) throw new Error("no image found");

      const res = await fetch(imgUrl);
      const buf = Buffer.from(await res.arrayBuffer());

      await sock.sendMessage(chatId, {
        image: buf,
        caption: `${toSC("walaanime")} - ${toSC(title)}\n${footer}`
      }, { quoted: m });
      await react("✔️");

    } catch (e) {
      console.log('[walaanime]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("walaanime failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
