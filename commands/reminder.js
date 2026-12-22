'use strict'
import config from '../config.js';
export default {
  name: "reminder",
  aliases: ["remind", "remindme"],
  description: "Set reminder",
  execute: async (sock, m, args) => {
    const toSC = (s) => {
      const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
      return String(s).toLowerCase().split('').map(c => mp[c] || c).join('');
    };
    const chatId = m.chat || m.key?.remoteJid;
    const react = async (emoji) => { try { await sock.sendMessage(chatId, { react: { text: emoji, key: m.key } }); } catch {} };
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      let timeStr = (args[0] || '').toLowerCase();
      let textMsg = args.slice(1).join(' ').trim();
      if (!timeStr || !textMsg) {
        await sock.sendMessage(chatId, { text: `${toSC("set reminder")}\n${toSC("example: .reminder 10m drink water")}\n${toSC("example: .reminder 1h call mum")}\n${toSC("use: 10s, 5m, 1h")}\n${footer}` }, { quoted: m });
        return;
      }
      let ms = 0;
      const num = parseInt(timeStr);
      if (timeStr.endsWith('s')) ms = num * 1000;
      else if (timeStr.endsWith('m')) ms = num * 60 * 1000;
      else if (timeStr.endsWith('h')) ms = num * 60 * 60 * 1000;
      else throw new Error("use format: 10s, 5m, 1h");
      if (ms < 5000) ms = 5000;
      if (ms > 24*60*60*1000) ms = 24*60*60*1000;
      await react("⏰");
      await sock.sendMessage(chatId, { text: `⏰ ${toSC("reminder set")}\n\n📝 ${textMsg}\n⏱️ ${toSC("in")}: ${timeStr}\n${footer}` }, { quoted: m });
      setTimeout(async () => {
        try { await sock.sendMessage(chatId, { text: `⏰ ${toSC("reminder!")}\n\n📝 ${textMsg}\n${footer}` }, { quoted: m }); } catch {}
      }, ms);
      await react("✔️");
    } catch (e) {
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("reminder failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
