'use strict'
function toSC(s){
 const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};
 return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('');
}
export default{
name:"invite",
aliases:["invitelink","grouplink","linkgc"],
execute: async(sock,m,args)=>{
 const chatId = m.key.remoteJid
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
 }
 const norm = (v) => String(v || '').split(':')[0].split('@')[0]
 const isOwner = senderIds.some(a => botIds.some(c => a && c && (a === c || norm(a) === norm(c))))
 let isAdmin = false
 if(meta){
  const me = meta.participants.find(p => String(p.id) === sender || String(p.lid || '') === sender)
  isAdmin = me && (me.admin === 'admin' || me.admin === 'superadmin')
 }
 if(!isOwner && !isAdmin) return await sock.sendMessage(chatId,{text:`⛔ ${toSC("only admins are allowed to use this command")}`},{quoted:m});
 await sock.sendMessage(chatId,{react:{text:"🔗",key:m.key}});
 try{
  let code = await sock.groupInviteCode(chatId);
  let link = `https://chat.whatsapp.com/${code}`;
  let groupName = meta?.subject || 'Group'
  let thumb = undefined
  try {
   const pic = await sock.profilePictureUrl(chatId, 'image')
   if(pic) thumb = Buffer.from(await (await fetch(pic)).arrayBuffer())
  } catch(e) {}
  // CARD ONLY - text is ONLY the link, no smallcaps, no footer in same message
  await sock.sendMessage(chatId, {
   text: link,
   linkPreview: {
    matchedText: link,
    canonicalUrl: link,
    title: groupName,
    description: 'WhatsApp Group Invite',
    jpegThumbnail: thumb
   }
  }, { quoted: m })
  const mentioned = ctx.mentionedJid || []
  if(mentioned[0]){
   await sock.sendMessage(chatId, { text: `@${String(mentioned[0]).split('@')[0]} ${toSC("here is invite link")}`, mentions: [mentioned[0]] }, { quoted: m })
  }
 }catch(e){
  console.log('INVITE ERROR:', e?.message || e)
  await sock.sendMessage(chatId,{text:`❌ ${toSC("failed to get invite link, bot must be admin")}`},{quoted:m});
 }
}
}
