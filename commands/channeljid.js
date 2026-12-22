function toSC(s){const mp={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(s).toLowerCase().split('').map(c=>mp[c]||c).join('')}
export default{
name:'channeljid',aliases:['chjid','getjid','newsletterjid','channel'],
execute:async(sock,m,args)=>{
try{
let input=(args[0]||m.quoted?.text||'').trim()
if(!input)return await sock.sendMessage(m.chat,{text:`${toSC("usage")}:\n.jid https://whatsapp.com/channel/xxxxxxxx\n.jid https://whatsapp.com/channel/0029Vb...`},{quoted:m})
await sock.sendMessage(m.chat,{text:`⏳ ${toSC("getting jid")}...`},{quoted:m})
let jid='',name='',followers='',code=''
// Extract code from link
let mm=input.match(/channel\/([A-Za-z0-9_-]+)/)
if(mm)code=mm[1]
else if(/^\d+@newsletter$/.test(input))jid=input
else if(/^\d+$/.test(input))jid=input+'@newsletter'
else if(input.includes('@newsletter'))jid=input
else code=input
// Try Baileys methods
if(!jid&&code){
try{
if(typeof sock.newsletterId==='function'){
let id=await sock.newsletterId(`https://whatsapp.com/channel/${code}`)
if(id)jid=id.includes('@')?id:id+'@newsletter'
}
}catch(e){console.log('[JID1]',e.message)}
}
if(!jid&&code){
try{
if(typeof sock.newsletterMetadata==='function'){
let meta=await sock.newsletterMetadata('invite',code)
if(meta?.id)jid=meta.id.includes('@')?meta.id:meta.id+'@newsletter'
if(meta?.name)name=meta.name
if(meta?.subscribers)followers=String(meta.subscribers)
}
}catch(e){console.log('[JID2]',e.message)}
}
if(!jid&&code){
try{
if(typeof sock.newsletterMetadata==='function'){
let meta=await sock.newsletterMetadata('jid',code+'@newsletter')
if(meta?.id)jid=meta.id.includes('@')?meta.id:meta.id+'@newsletter'
if(meta?.name)name=meta.name
if(meta?.subscribers)followers=String(meta.subscribers)
}
}catch(e){console.log('[JID3]',e.message)}
}
if(!jid)return await sock.sendMessage(m.chat,{text:`❌ ${toSC("could not get jid")}\n${toSC("check link is a channel link")}`},{quoted:m})
// Try get name if still missing
if(!name){
try{
if(typeof sock.newsletterMetadata==='function'){
let meta=await sock.newsletterMetadata('jid',jid)
if(meta?.name)name=meta.name
if(meta?.subscribers)followers=String(meta.subscribers)
}
}catch{}
}
let msg=`✅ ${toSC("channel jid found")}\n\n`
if(name)msg+=`📢 ${toSC("name")}: ${name}\n`
if(followers)msg+=`👥 ${toSC("followers")}: ${followers}\n`
if(code)msg+=`🔗 ${toSC("link")}: https://whatsapp.com/channel/${code}\n\n`
msg+=`> ${jid}\n\n`
msg+=`${toSC("copy the jid above")}\n`
msg+=`> ${toSC("powered by storm")} 𝐗`
await sock.sendMessage(m.chat,{text:msg},{quoted:m})
}catch(e){await sock.sendMessage(m.chat,{text:`❌ ${e.message}`},{quoted:m})}
}}
