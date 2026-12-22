'use strict'
function toSC(t){
  const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
  return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}
function baseNum(jid){
  return String(jid||'').split('@')[0].split(':')[0].replace(/[^0-9]/g,'');
}
export default {
  name: "speedkick",
  description: "Kick ALL members fast - admins + bot owner only, no numbers to hardcode",
  aliases: ["skick", "fastkick", "kickallfast"],
  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid;
    const footer = `> ${toSC("powered by storm x")}`;
    try {
      if(!chatId.endsWith('@g.us')){
        return await sock.sendMessage(chatId, { text: `${toSC("this command only works in groups")}\n${footer}` }, { quoted: m });
      }
      const sender = m.sender || m.key?.participant || m.key?.remoteJid;
      const meta = await sock.groupMetadata(chatId);
      const botJid = sock.user?.id || "";
      // OWNER = bot's own number. In multi-device / self-bot, YOU are the bot.
      // No list of 1000 numbers needed.
      const senderIsOwner = baseNum(sender) === baseNum(botJid) || m.key?.fromMe === true;
      const isAdmin = (jid) => !!meta.participants?.find(p => p.id === jid)?.admin || !!meta.participants?.find(p => baseNum(p.id) === baseNum(jid))?.admin;
      const senderIsAdmin = isAdmin(sender);
      if(!senderIsAdmin && !senderIsOwner){
        return await sock.sendMessage(chatId, { text: `⛔ ${toSC("admins / owner only")}\n${footer}` }, { quoted: m });
      }
      if(!isAdmin(botJid) && !senderIsOwner){
        return await sock.sendMessage(chatId, { text: `⛔ ${toSC("bot must be admin to kick")}\n${footer}` }, { quoted: m });
      }
      const targets = meta.participants
        .filter(p => !p.admin && baseNum(p.id) !== baseNum(botJid) && baseNum(p.id) !== baseNum(sender))
        .map(p => p.id);
      if(!targets.length){
        return await sock.sendMessage(chatId, { text: `${toSC("no members to kick")} - ${toSC("only admins left")}\n${footer}` }, { quoted: m });
      }
      await sock.sendMessage(chatId, { text: `⚡ ${toSC("speed kicking")} ${targets.length} ${toSC("members")}... 💨\n${footer}` }, { quoted: m });
      let kicked = 0, failed = 0;
      for(let i=0; i<targets.length; i+=5){
        const batch = targets.slice(i, i+5);
        const results = await Promise.allSettled(batch.map(jid => sock.groupParticipantsUpdate(chatId, [jid], 'remove')));
        results.forEach(r => r.status === 'fulfilled' ? kicked++ : failed++);
      }
      await sock.sendMessage(chatId, { text: `✅ ${toSC("speed kick done")}\n\n⚡ ${toSC("kicked")}: ${kicked}\n❌ ${toSC("failed")}: ${failed}\n\n${footer}` }, { quoted: m });
    } catch(e){
      console.log('[speedkick]', e.message);
      await sock.sendMessage(chatId, { text: `${toSC("speedkick failed")} - ${toSC("try again")}\n${footer}` }, { quoted: m });
    }
  }
};
