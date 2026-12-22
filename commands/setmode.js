'use strict'
import config from '../config.js';

export default {
  name: "setmode",
  aliases: ["setmode2"],
  description: "Set bot mode public/private - owner only",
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
      let input = (args[0] || '').trim().toLowerCase();
      if (!['public','private','self','all'].includes(input)) {
        await sock.sendMessage(chatId, { text: `${toSC("choose mode")}\n${toSC("example: .setmode public")}\n${toSC("example: .setmode private")}\n${toSC("current mode")}: ${config.mode || 'PUBLIC'}\n${footer}` }, { quoted: m });
        return;
      }
      const mode = input === 'self' ? 'private' : input === 'all' ? 'public' : input;
      config.mode = mode.toUpperCase();
      global.mode = mode.toUpperCase();
      await react("✔️");
      await sock.sendMessage(chatId, { text: `${toSC("mode changed")}\n\n✅ ${toSC("new mode")}: ${mode.toUpperCase()}\n👑 ${toSC("owner")}: STORM X\n${footer}` }, { quoted: m });
    } catch (e) {
      console.log('[setmode]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("setmode failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
