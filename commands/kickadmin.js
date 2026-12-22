'use strict'
function toSC(s){
 const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
 return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('');
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
export default{
name:"kickadmin",
aliases:["kadmin","removeadmin"],
execute: async(sock,m,args)=>{
 const chatId = m.key.remoteJid
 const footer = `> ${toSC("powered by storm x")}`
 if(!chatId || !chatId.endsWith('@g.us')) return await sock.sendMessage(chatId,{text:`❌ ${toSC("group only")}`},{quoted:m});
 const sender = m.key.participant || m.key.remoteJid
 const ctx = m.message?.extendedTextMessage?.contextInfo || m.message?.imageMessage?.contextInfo || m.message?.videoMessage?.contextInfo || {}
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
 const isOwner = senderIds.some(a => botIds.some(c => a && c && (a === c || norm(a) === norm(c) || norm(a) === norm(botJid))))
 if(!isOwner){
  console.log('KICKADMIN OWNER FAIL:', { sender, senderIds, botJid, botIds })
  return await sock.sendMessage(chatId,{text:`⛔ ${toSC("owner only command, admins and sudo not allowed")}`},{quoted:m});
 }
 await sock.sendMessage(chatId,{react:{text:"💀",key:m.key}});
 let target = null
 if(ctx.participant) target = ctx.participant
 else if(ctx.mentionedJid && ctx.mentionedJid[0]) target = ctx.mentionedJid[0]
 else if(args[0]) {
  let num = String(args[0]).replace(/[^0-9]/g,'');
  if(num) target = num + '@s.whatsapp.net';
 }
 if(!target) return await sock.sendMessage(chatId,{text:`${toSC("usage")}:\n.kickadmin @admin\n${toSC("or reply to admin")}\n\n${footer}`},{quoted:m});
 let targetData = null
 if(meta){
  targetData = meta.participants.find(p => String(p.id) === target || String(p.id).split('@')[0] === String(target).split('@')[0] || String(p.lid || '') === target || String(p.phoneNumber || '') === String(target).split('@')[0])
  if(targetData) target = targetData.id
  if(!targetData) return await sock.sendMessage(chatId,{text:`❌ ${toSC("user not in group")}\n\n${footer}`},{quoted:m});
  if(!(targetData.admin === 'admin' || targetData.admin === 'superadmin')) return await sock.sendMessage(chatId,{text:`❌ @${String(target).split('@')[0]} ${toSC("is not admin")}`, mentions:[target]},{quoted:m});
 }
 const isBot = botIds.some(c => c && (String(target) === c || norm(target) === norm(c)))
 if(isBot) return await sock.sendMessage(chatId,{text:`❌ ${toSC("cant kick bot")}`},{quoted:m});
 try{
  await sock.groupParticipantsUpdate(chatId,[target],"remove");
 }catch(e){
  console.log('KICKADMIN ERROR:', e?.message || e)
  return await sock.sendMessage(chatId,{text:`❌ ${toSC("failed")}: ${e?.message || 'unknown'}`},{quoted:m});
 }
 await sleep(1500)
 let stillThere = true
 try {
  const fresh = await sock.groupMetadata(chatId)
  const check = fresh.participants.find(p => String(p.id) === target || String(p.id).split('@')[0] === String(target).split('@')[0])
  stillThere = !!check
 } catch(e) {}
 if(stillThere){
  return await sock.sendMessage(chatId,{text:`❌ ${toSC("kick failed, whatsapp blocked removing creator / superadmin")}\n\n${footer}`},{quoted:m});
 }
 await sock.sendMessage(chatId,{text:`💀 @${String(target).split('@')[0]} ${toSC("admin kicked")}\n\n${toSC("kicked by owner")}\n${footer}`, mentions:[target]});
}
}
