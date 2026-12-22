'use strict'
import config from '../config.js';

export default {
  name: "list-users",
  aliases: ["listusers", "users", "allusers"],
  description: "List bot users - owner only",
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
      await react("👥");
      const chats = await sock.groupFetchAllParticipating().catch(()=>({}));
      const groups = Object.keys(chats).length;
      let users = Object.keys(global.db?.users || {});
      let text = `👥 ${toSC("bot stats")}\n\n` +
        `👑 ${toSC("owner")}: STORM X\n` +
        `👥 ${toSC("users in db")}: ${users.length}\n` +
        `🏠 ${toSC("groups")}: ${groups}\n\n`;
      if (users.length) text += users.slice(0,20).map((u,i)=>`${i+1}. +${u.split('@')[0]}`).join('\n');
      text += `\n${footer}`;
      await sock.sendMessage(chatId, { text }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[list-users]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("list-users failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
