'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
export default {
  name: "creategroup",
  description: "Create a new WhatsApp group",
  aliases: ["cg", "newgroup", "makegroup"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      const full = args.join(" ").trim();
      // .creategroup Group Name | @user @user
      const [namePart] = full.split("|");
      const groupName = (namePart || "").trim();
      if(!groupName){
        return await sock.sendMessage(chatId, { text:
          `${toSC("usage")}:\n` +
          `.creategroup ${toSC("my group")}\n` +
          `.creategroup ${toSC("my group")} | @user @user\n\n` +
          `${toSC("tip")}: ${toSC("tag people to add them, or reply to someone")}\n\n${footer}`
        }, { quoted: m });
      }
      // collect participants: mentions + quoted sender
      let participants = [];
      const mentioned = m.msg?.contextInfo?.mentionedJid || m.mentionedJid || [];
      if(mentioned.length) participants.push(...mentioned);
      const quotedJid = m.msg?.contextInfo?.participant;
      if(quotedJid) participants.push(quotedJid);
      // dedupe + remove bot itself
      const botJid = sock.user?.id?.split(':')[0] + '@s.whatsapp.net';
      participants = [...new Set(participants)].filter(j => j !== botJid);
      await sock.sendMessage(chatId, { text: `${toSC("creating group")} "${groupName}"... 👥\n${footer}` }, { quoted: m });
      const res = await sock.groupCreate(groupName, participants);
      const gid = res?.id || res?.gid;
      const invite = gid ? await sock.groupInviteCode(gid).catch(()=>null) : null;
      let txt =
        `✅ ${toSC("group created")}\n\n` +
        `📌 ${toSC("name")}: ${groupName}\n` +
        `👥 ${toSC("members")}: ${participants.length || 0}\n`;
      if(invite) txt += `🔗 ${toSC("link")}: https://chat.whatsapp.com/${invite}\n`;
      txt += `\n${footer}`;
      await sock.sendMessage(chatId, { text: txt }, { quoted: m });
      // send welcome in new group
      if(gid) await sock.sendMessage(gid, { text: `👋 ${toSC("welcome to")} ${groupName}\n\n${footer}` });
    } catch(e){
      console.log('[creategroup]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("creategroup failed")} - ${toSC("bot must be able to create groups")}\n${footer}` }, { quoted: m });
    }
  }
};
