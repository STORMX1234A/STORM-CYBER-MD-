function toSC(s){
  const mp = {a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
  return String(s ?? '').toLowerCase().split('').map(c => mp[c] || c).join('');
}

export default {
  name: "promote",
  aliases: ["makeadmin", "admin"],
  execute: async (sock, m, args) => {
    if (!m.isGroup) return await sock.sendMessage(m.chat, {
      text: `❌ ${toSC("group only")}`
    }, { quoted: m });

    let meta = await sock.groupMetadata(m.chat);
    let isAdmin = m.isSenderAdmin;

    if (!m.isOwner && !isAdmin) return await sock.sendMessage(m.chat, {
      text: `⛔ ${toSC("quantum clearance required")}`
    }, { quoted: m });

    let botId = m.botNumber || sock.user.id.split(':')[0];
    let botJid = botId + '@s.whatsapp.net';

    await sock.sendMessage(m.chat, { react: { text: "⬆️", key: m.key } });

    let target = m.mentionedJid[0] || (m.quoted ? m.quoted.sender : null);

    if (!target) return await sock.sendMessage(m.chat, {
      text: `${toSC("mention a user or reply")}`
    }, { quoted: m });

    try {
      await sock.groupParticipantsUpdate(m.chat, [target], "promote");
      await sock.sendMessage(m.chat, {
        text: `@${target.split('@')[0]} ${toSC("has been promoted to admins")}\n\n> ${toSC("storm cyber md")}`,
        mentions: [target]
      }, { quoted: m });
    } catch {
      await sock.sendMessage(m.chat, {
        text: `❌ ${toSC("failed to promote")}`
      }, { quoted: m });
    }
  }
}
