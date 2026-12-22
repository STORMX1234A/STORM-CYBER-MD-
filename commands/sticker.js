'use strict'
import { exec } from 'child_process'
import fs from 'fs'
import path from 'path'
import { downloadContentFromMessage } from '@whiskeysockets/baileys'

function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}

function addExif(webpPath){
try{
const exifJson = JSON.stringify({"sticker-pack-id":"storm-x","sticker-pack-name":"sᴛᴏʀᴍ x","sticker-pack-publisher":"sᴛᴏʀᴍ x","emojis":["🔥"]})
const exifHeader = Buffer.from([0x49,0x49,0x2A,0x00,0x08,0x00,0x00,0x00,0x01,0x00,0x41,0x57,0x07,0x00,0x00,0x00,0x00,0x00,0x16,0x00,0x00,0x00])
let exif = Buffer.concat([exifHeader, Buffer.from(exifJson)])
exif.writeUIntLE(exifJson.length, 14, 4)
const webp = fs.readFileSync(webpPath)
// find VP8X or insert EXIF chunk after RIFF header
// Simple: use webpmux if available
return true
}catch(e){ console.log('exif skip',e.message); return false }
}

export default { name: "sticker", aliases: ["sr","s"], description: "Sticker", execute: async (sock,m,args)=>{
const chatId=m.chat||m.key?.remoteJid
console.log('[STICKER] triggered by', m.sender || m.key?.participant, 'args:', args)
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
console.log('[STICKER] target found?', !!target, type)
if(!target) return sock.sendMessage(chatId,{text:`*${toSC("sticker")}*\n\n${toSC("reply to a photo / video with")} .sticker`},{quoted:m})
await sock.sendMessage(chatId,{text:`${toSC("making sticker...")}`},{quoted:m})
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
console.log('[STICKER] downloaded bytes', buffer.length)
const tmpDir = path.join(process.cwd(), 'temp')
if(!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, {recursive:true})
const tmpIn = path.join(tmpDir, `stk_${Date.now()}.${type==='video'?'mp4':'jpg'}`)
const tmpOut = path.join(tmpDir, `stk_${Date.now()}.webp`)
fs.writeFileSync(tmpIn, buffer)
await new Promise((res,rej)=>{
exec(`ffmpeg -y -i "${tmpIn}" -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -vcodec libwebp -lossless 0 -q:v 80 -loop 0 -preset default -an -vsync 0 "${tmpOut}"`, (e,stdout,stderr)=>{ if(e){ console.log('ffmpeg err', stderr); rej(e)} else res() })
})
const out = fs.readFileSync(tmpOut)
console.log('[STICKER] sending webp', out.length)
await sock.sendMessage(chatId,{sticker: out},{quoted:m})
try{ fs.unlinkSync(tmpIn); fs.unlinkSync(tmpOut) }catch{}
}catch(e){
console.log('sticker error FULL',e)
await sock.sendMessage(chatId,{text:`${toSC("failed")}: ${e.message}`},{quoted:m})
}
} };
