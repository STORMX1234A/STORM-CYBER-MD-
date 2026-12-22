'use strict'

import fs from 'fs'

let cachedImg = null
let cachedImgTime = 0
let isLoadingImg = false

function getLocalImage(){
  const tries = ['./assets/menuthumb.jpg','./assets/menu.jpg','./assets/menuthumb.png','./assets/menu.png']
  for(const p of tries){
    try{
      if(fs.existsSync(p)){
        const stat = fs.statSync(p)
        if(stat.size > 0 && stat.size < 800 * 1024) return fs.readFileSync(p)
      }
    }catch(e){}
  }
  return null
}

async function preloadImage(){
  if(cachedImg) return cachedImg
  if(isLoadingImg) return cachedImg
  isLoadingImg = true
  try{
    const local = getLocalImage()
    if(local){ cachedImg = local; cachedImgTime = Date.now(); isLoadingImg = false; return cachedImg }
    const controller = new AbortController()
    const timeout = setTimeout(()=>controller.abort(), 4000)
    const res = await fetch("https://files.catbox.moe/pznw3z.jpg", { signal: controller.signal })
    clearTimeout(timeout)
    if(res.ok){
      const buf = Buffer.from(await res.arrayBuffer())
      if(buf.length > 0 && buf.length < 800*1024){ cachedImg = buf; cachedImgTime = Date.now() }
    }
  }catch(e){}
  isLoadingImg = false
  return cachedImg
}
preloadImage()

async function getMenuImage(){
  if(cachedImg && (Date.now() - cachedImgTime) < 3600000) return cachedImg
  return await preloadImage()
}

export default {
name:"bot-info-hub",
alias:["bot-info-hub","botinfohub","botinfo"],
execute: async(sock, m, ctx)=>{
  const chatId = m.chat || m.key?.remoteJid || m.from
  const incoming = ctx?.msg || m
  const quotedMsg = incoming?.key ? incoming : (m.key ? m : undefined)
  const jid = "120363414065055650@newsletter"

  let text = `> ╭════〘 *ʙᴏᴛ-ɪɴғᴏ-ʜᴜʙ* 〙════⊷❍
> ┃✯│
> ┃✯│ ᴡᴇʟᴄᴏᴍᴇ ᴛᴏ sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ ʙᴏᴛ ɪɴғᴏ ʜᴜʙ
> ┃✯│ ʜᴇʀᴇ ʏᴏᴜ ᴡɪʟʟ ғɪɴᴅ ᴀʟʟ ᴛʜᴇ ᴏғғɪᴄɪᴀʟ ʟɪɴᴋs
> ┃✯│ sᴛᴀʏ ᴄᴏɴɴᴇᴄᴛᴇᴅ ғᴏʀ ʟᴀᴛᴇsᴛ ᴜᴘᴅᴀᴛᴇs ᴀɴᴅ ɴᴇᴡs
> ┃✯│
> ┃✯│➣ *ᴄʜᴀɴɴᴇʟ*
> ┃✯│ ᴊᴏɪɴ ᴏᴜʀ ᴏғғɪᴄɪᴀʟ ᴄʜᴀɴɴᴇʟ ғᴏʀ ᴜᴘᴅᴀᴛᴇs,
> ┃✯│ ɴᴇᴡ ᴄᴍᴅs ᴀɴᴅ ᴀɴɴᴏᴜɴᴄᴇᴍᴇɴᴛs
> ┃✯│ https://whatsapp.com/channel/0029Vb8NIZf4SpkJvluL3G3P
> ┃✯│
> ┃✯│➣ *ᴘᴀɪʀ ʟɪɴᴋ*
> ┃✯│ ᴘᴀɪʀ ʏᴏᴜʀ ʙᴏᴛ ᴇᴀsɪʟʏ ʜᴇʀᴇ ᴀɴᴅ sᴛᴀʀᴛ ᴜsɪɴɢ
> ┃✯│ sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ ɪɴ ᴍɪɴᴜᴛᴇs
> ┃✯│ https://t.me/Cyber_advanced_md_bot
> ┃✯│
> ┃✯│ ᴛʜᴀɴᴋs ғᴏʀ ᴜsɪɴɢ sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍
> *© ᴘᴏᴡᴇʀᴇᴅ ʙʏ _sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ_*`

  const contextInfo = {
    isForwarded: true,
    forwardingScore: 999,
    forwardedNewsletterMessageInfo: {
      newsletterJid: jid,
      newsletterName: "sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ",
      serverMessageId: 145
    }
  }

  try{
    const imgBuf = await getMenuImage()
    if(imgBuf){
      await sock.sendMessage(chatId, { image: imgBuf, caption: text, contextInfo }, { quoted: quotedMsg })
      return
    }
  }catch{}

  try{
    await sock.sendMessage(chatId, { text, contextInfo }, { quoted: quotedMsg })
    return
  }catch{}

  try{
    await sock.sendMessage(chatId, { text }, { quoted: quotedMsg })
  }catch{}
}
}
