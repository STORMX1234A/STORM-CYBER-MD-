'use strict'
import config from '../config.js';

export default {
  name: "leave2",
  aliases: ["exitgroup"],
  description: "Leave group - owner only",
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
      if (!chatId.endsWith('@g.us')) {
        await sock.sendMessage(chatId, { text: `${toSC("use this in a group")}\n${footer}` }, { quoted: m });
        return;
      }
      await sock.sendMessage(chatId, { text: `👋 ${toSC("bye everyone")} - ${toSC("storm x told me to leave")}\n${footer}` }, { quoted: m });
      await sock.groupLeave(chatId);
    } catch (e) {
      console.log('[leave2]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("leave2 failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
