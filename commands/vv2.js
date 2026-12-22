'use strict'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'
import { getStoredMessage } from '../utils/vv-store.js'
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
async function download(target, type){
const stream = await downloadContentFromMessage(target, type==='audio'?'audio':type)
let b=Buffer.from([])
for await(const c of stream) b=Buffer.concat([b,c])
return b
}
export default { name: "vv2", aliases: ["viewonce2","vvv"], description: "VV2 react eye + open", execute: async (sock,m,args)=>{
const chatId=m.chat||m.key?.remoteJid
const senderJid = m.sender || m.key?.participant || m.key?.remoteJid || chatId
const isGroup = chatId?.endsWith('@g.us')
try{
const full = m.message || m.msg || m
const ctx = full?.extendedTextMessage?.contextInfo || m?.contextInfo || m?.msg?.contextInfo || {}
const quotedRaw = ctx.quotedMessage || m?.quotedMessage || m?.quoted?.message || m?.quoted || null
if(!quotedRaw) return sock.sendMessage(chatId,{text:`*${toSC("vv2")}*\n\n${toSC("reply to a view once with")} .vv2`},{quoted:m})
// 1. REACT EYE ON VIEW-ONCE
const quotedKey = { remoteJid: chatId, id: ctx.stanzaId, fromMe: false, participant: ctx.participant }
try{ await sock.sendMessage(chatId, { react: { text: '👁️', key: quotedKey } }) }catch(e){ console.log('[VV2] react fail', e.message) }
await sock.sendMessage(chatId,{text:`${toSC("opening view once...")}`},{quoted:m})
// 2. TRY VV-STORE FIRST - this has original with directPath
let target=null, type=null
try{
const stored = getStoredMessage(sock, { id: ctx.stanzaId })
console.log('[VV2] vv-store found?', !!stored)
if(stored){
let cur = stored
for(let i=0;i<8 && cur;i++){
const w = cur.viewOnceMessage || cur.viewOnceMessageV2 || cur.viewOnceMessageV2Extension || cur.ephemeralMessage || cur.documentWithCaptionMessage
if(w?.message){ cur = w.message; continue }
break
}
if(cur?.imageMessage){ target=cur.imageMessage; type='image' }
else if(cur?.videoMessage){ target=cur.videoMessage; type='video' }
else if(cur?.audioMessage){ target=cur.audioMessage; type='audio' }
}
}catch(e){ console.log('[VV2] vv-store fail', e.message) }
// 3. Fallback: quoted.download
if(!target && m?.quoted?.download){
try{
const buf = await m.quoted.download()
if(buf?.length){
const caption = `> ${toSC("view once opened")}\n> ${toSC("powered by storm x")}`
await sock.sendMessage(senderJid,{image:buf,caption},{quoted:m})
if(isGroup) await sock.sendMessage(chatId,{text:`${toSC("sent in your inbox")} ✅`},{quoted:m})
return
}
}catch(e){ console.log('[VV2] quoted.download fail', e.message) }
}
// 4. Fallback: quoted raw
if(!target){
function unwrap(msg){
if(!msg) return null
if(msg.viewOnceMessage?.message) return msg.viewOnceMessage.message
if(msg.viewOnceMessageV2?.message) return msg.viewOnceMessageV2.message
if(msg.ephemeralMessage?.message) return unwrap(msg.ephemeralMessage.message)
return msg
}
const inner = unwrap(quotedRaw)
if(inner?.imageMessage){ target=inner.imageMessage; type='image' }
else if(inner?.videoMessage){ target=inner.videoMessage; type='video' }
else if(inner?.audioMessage){ target=inner.audioMessage; type='audio' }
}
if(!target) throw new Error('not found in store - send view once AFTER bot restart, then .vv2 quickly')
console.log('[VV2] target url?', !!target.url, 'directPath?', !!target.directPath)
const buffer = await download(target, type)
console.log('[VV2] downloaded', buffer.length)
const caption = `> ${toSC("view once opened")}\n> ${toSC("powered by storm x")}`
if(type==='video') await sock.sendMessage(senderJid,{video:buffer,caption},{quoted:m})
else if(type==='audio') await sock.sendMessage(senderJid,{audio:buffer,mimetype:'audio/mp4',ptt:false},{quoted:m})
else await sock.sendMessage(senderJid,{image:buffer,caption},{quoted:m})
if(isGroup) await sock.sendMessage(chatId,{text:`${toSC("sent in your inbox")} ✅`},{quoted:m})
}catch(e){
console.log('vv2 error',e)
await sock.sendMessage(chatId,{text:`${toSC("failed")}: ${e.message}`},{quoted:m})
}
} };
