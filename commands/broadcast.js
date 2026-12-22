'use strict'
import config from '../config.js';

export default {
  name: "broadcast",
  aliases: ["bc", "broadcast2"],
  description: "Broadcast to all chats - owner only",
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
    if (!(m.isOwner || m.isSubBotOwner || m.isDevOwner)) {
      await react("🚫");
      await sock.sendMessage(chatId, { text: `${toSC("this command is for owner only")}\n${footer}` }, { quoted: m });
      return;
    }
    try {
      let input = args.join(' ').trim();
      if (!input) {
        await sock.sendMessage(chatId, { text: `${toSC("send broadcast message")}\n${toSC("example: .broadcast hello everyone")}\n${footer}` }, { quoted: m });
        return;
      }
      await react("📢");
      const chats = await sock.groupFetchAllParticipating().catch(()=>({}));
      const groupIds = Object.keys(chats);
      let sent = 0;
      const msg = `📢 *STORM CYBER MD - BROADCAST*\n\n${input}\n\n> Powered by STORM X`;
      for (let id of groupIds) {
        try { await sock.sendMessage(id, { text: msg }); sent++; await new Promise(r=>setTimeout(r,500)); } catch {}
      }
      await sock.sendMessage(chatId, { text: `${toSC("broadcast done")}\n\n✅ ${toSC("sent to")}: ${sent} ${toSC("groups")}\n${footer}` }, { quoted: m });
      await react("✔️");
    } catch (e) {
      console.log('[broadcast]', e.message);
      await react("❌");
      await sock.sendMessage(chatId, { text: `${toSC("broadcast failed")}\n${e.message}\n${footer}` }, { quoted: m });
    }
  }
};
