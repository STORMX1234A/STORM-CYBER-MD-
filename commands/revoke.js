'use strict'
function toSC(s){
 const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
 return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('');
}
export default{
name:"revoke",
aliases:["resetlink","revokelink"],
execute: async(sock,m,args)=>{
 const chatId = m.key.remoteJid
 if(!chatId || !chatId.endsWith('@g.us')) return await sock.sendMessage(chatId,{text:`❌ ${toSC("group only")}`},{quoted:m});
 const sender = m.key.participant || m.key.remoteJid
 const botJid = sock.user?.id || ''
 let meta = null
 try { meta = await sock.groupMetadata(chatId) } catch(e) {}
 let senderIds = [String(sender)]
 let botIds = [String(botJid)]
 if(meta){
  const s = meta.participants.find(p => String(p.id) === sender || String(p.lid || '') === sender)
  if(s) senderIds.push(String(s.id), String(s.lid || ''), String(s.phoneNumber || ''))
  const b = meta.participants.find(p => String(p.id) === botJid || String(p.lid || '') === botJid || String(p.phoneNumber || '') === botJid)
  if(b) botIds.push(String(b.id), String(b.lid || ''), String(b.phoneNumber || ''))
  if(!b){
   const b2 = meta.participants.find(p => String(p.id).split(':')[0] === String(botJid).split(':')[0])
   if(b2) botIds.push(String(b2.id), String(b2.lid || ''), String(b2.phoneNumber || ''))
  }
 }
 const norm = (v) => String(v || '').split(':')[0].split('@')[0]
 const isOwner = senderIds.some(a => botIds.some(c => a && c && (a === c || norm(a) === norm(c))))
 let isAdmin = false
 let isBotAdmin = false
 if(meta){
  const me = meta.participants.find(p => String(p.id) === sender || String(p.lid || '') === sender)
  isAdmin = me && (me.admin === 'admin' || me.admin === 'superadmin')
  const bot = meta.participants.find(p => botIds.some(b => b && (String(p.id) === b || String(p.lid || '') === b || norm(p.id) === norm(b))))
  isBotAdmin = bot && (bot.admin === 'admin' || bot.admin === 'superadmin')
 }
 if(!isOwner && !isAdmin) return await sock.sendMessage(chatId,{text:`⛔ ${toSC("only admins are allowed to use this command")}`},{quoted:m});
 await sock.sendMessage(chatId,{react:{text:"🔗",key:m.key}});
 if(!isBotAdmin) return await sock.sendMessage(chatId,{text:`❌ ${toSC("bot must be admin")}`},{quoted:m});
 try{
  await sock.groupRevokeInvite(chatId);
  await sock.sendMessage(chatId,{text:`🔗 ${toSC("gc link reseted, new link below")}\n\n> ${toSC("powered by storm x")}`},{quoted:m});
  await new Promise(r=>setTimeout(r,1000));
  let code = await sock.groupInviteCode(chatId);
  let link = `https://chat.whatsapp.com/${code}`;
  await sock.sendMessage(chatId,{text: link},{quoted:m});
 }catch(e){
  console.log('REVOKE ERROR:', e?.message || e)
  await sock.sendMessage(chatId,{text:`❌ ${e.message}`},{quoted:m});
 }
}
}
