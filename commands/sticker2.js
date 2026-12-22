'use strict'
import { exec } from 'child_process'
import fs from 'fs'
import path from 'path'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'

function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}

export default { name: "sticker2", aliases: ["s2"], description: "Sticker Full", execute: async (sock,m,args)=>{
const chatId=m.chat||m.key?.remoteJid
try{
const full = m.message || m.msg || m
const ctx = full?.extendedTextMessage?.contextInfo || m?.contextInfo || m?.msg?.contextInfo || {}
const quotedRaw = ctx.quotedMessage || m?.quotedMessage || m?.quoted?.message || m?.quoted || null
function unwrap(msg){
if(!msg) return null
if(msg.viewOnceMessage) return unwrap(msg.viewOnceMessage.message)
if(msg.viewOnceMessageV2) return unwrap(msg.viewOnceMessageV2.message)
if(msg.ephemeralMessage) return unwrap(msg.ephemeralMessage.message)
if(msg.documentWithCaptionMessage) return unwrap(msg.documentWithCaptionMessage.message)
return msg
}
let target=null, type=null
const direct = unwrap(full)
if(direct?.imageMessage){ target=direct.imageMessage; type='image' }
else if(direct?.videoMessage){ target=direct.videoMessage; type='video' }
else if(direct?.stickerMessage){ target=direct.stickerMessage; type='sticker' }
if(!target && quotedRaw){
const q = unwrap(quotedRaw)
if(q?.imageMessage){ target=q.imageMessage; type='image' }
else if(q?.videoMessage){ target=q.videoMessage; type='video' }
else if(q?.stickerMessage){ target=q.stickerMessage; type='sticker' }
}
if(!target && m?.quoted){
if(m.quoted.imageMessage){ target=m.quoted.imageMessage; type='image' }
else if(m.quoted.videoMessage){ target=m.quoted.videoMessage; type='video' }
else if(m.quoted.message?.imageMessage){ target=m.quoted.message.imageMessage; type='image' }
}
if(!target) return sock.sendMessage(chatId,{text:`*${toSC("sticker2")}*\n\n${toSC("reply to a photo / video with")} .sticker2\n${toSC("or send photo with caption")} .sticker2`},{quoted:m})
await sock.sendMessage(chatId,{text:`${toSC("making sticker2...")}`},{quoted:m})
let buffer
try{
if(false){
const fakeMsg = { message: { [type==='video'?'videoMessage': type==='sticker'?'stickerMessage':'imageMessage']: target } }
buffer = await sock.downloadMediaMessage(fakeMsg)
} else throw new Error('no downloadMedia')
}catch{
const stream = await downloadContentFromMessage(target, type==='video'?'video':'image')
buffer = Buffer.from([])
for await(const chunk of stream) buffer = Buffer.concat([buffer, chunk])
}
const tmpDir = path.join(process.cwd(), 'temp')
if(!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, {recursive:true})
const tmpIn = path.join(tmpDir, `stk2_${Date.now()}.${type==='video'?'mp4':'jpg'}`)
const tmpOut = path.join(tmpDir, `stk2_${Date.now()}.webp`)
fs.writeFileSync(tmpIn, buffer)
// DIFFERENCE: no pad / no crop - just scale to max 512, keep full image
await new Promise((res,rej)=>{
exec(`ffmpeg -y -i "${tmpIn}" -vf "scale='min(512,iw)':-2" -vcodec libwebp -lossless 0 -q:v 80 -loop 0 -preset default -an -vsync 0 "${tmpOut}"`, (e)=> e?rej(e):res())
})
const out = fs.readFileSync(tmpOut)
await sock.sendMessage(chatId,{sticker: out},{quoted:m})
fs.unlinkSync(tmpIn); fs.unlinkSync(tmpOut)
}catch(e){
console.log('sticker2 error',e)
await sock.sendMessage(chatId,{text:`${toSC("failed")}: ${e.message}`},{quoted:m})
}
} };
