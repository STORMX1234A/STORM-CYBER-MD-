'use strict'

import fs from 'fs'
import path from 'path'
import os from 'os'

let cachedImg = null
let cachedImgTime = 0
let isLoadingImg = false
let menuQueue = []
let processingQueue = false
const userCooldown = new Map()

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

const sleep = (ms) => new Promise(r => setTimeout(r, ms))

function getRealPrefix(ctx, m) {
  if (ctx?.prefix) return ctx.prefix
  if (m?.prefix) return m.prefix
  try {
    const body = m?.message?.conversation || m?.message?.extendedTextMessage?.text || ""
    if (body) {
      const match = body.trim().match(/^(.)(menu|help|list)/i)
      if (match) return match[1]
    }
  } catch {}
  return global.prefix || global.botPrefix || "."
}

function getRealMode(botNum) {
  try {
    const files = [
      path.resolve(process.cwd(), "database", `mode_${botNum}.json`),
      path.resolve(process.cwd(), "database", "settings.json")
    ]
    for (const f of files) {
      if (fs.existsSync(f)) {
        const j = JSON.parse(fs.readFileSync(f, "utf8"))
        const m = j.mode || j.data?.mode || j.botMode
        if (m && ["public","private","self"].includes(String(m).toLowerCase())) return String(m).toUpperCase()
      }
    }
  } catch {}
  return global.botMode || global.mode || "public"
}

export default {
name:"utility-menu",
alias:[],
execute: async(sock, m, ctx)=>{
  const chatId = m.chat || m.key?.remoteJid || m.from
  const senderId = m.sender || m.key?.participant || chatId
  const incoming = ctx?.msg || m
  const quotedMsg = incoming?.key ? incoming : (m.key ? m : undefined)
  const jid = "120363414065055650@newsletter"

  const now = Date.now()
  const last = userCooldown.get(senderId) || 0
  if (now - last < 2000) return
  userCooldown.set(senderId, now)
  setTimeout(()=>userCooldown.delete(senderId), 5000)

  return new Promise((resolve)=>{
    menuQueue.push(async()=>{
      try{ await runMenu() }catch(e){} finally{ resolve() }
    })
    processQueue()
  })

  async function processQueue(){
    if(processingQueue) return
    processingQueue = true
    while(menuQueue.length > 0){
      const job = menuQueue.shift()
      try{ await job() }catch(e){}
      await sleep(150)
    }
    processingQueue = false
  }

  async function runMenu(){
  try{
  let botNum = (sock.user?.id?.split(":")[0]?.split("@")[0] || "").replace(/[^0-9]/g, "")
  let prefix = getRealPrefix(ctx, m)
  let pushuser = ctx?.msg?.pushName || m.pushName || "User"
  let mode = getRealMode(botNum)
  let ramUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
  let ramTotal = (os.totalmem() / 1024 / 1024 / 1024).toFixed(0)
  let d = new Date()
  let dateStr = `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`
  let dayName = d.toLocaleDateString('en-US',{weekday:'long'})
  let uptimeSec = process.uptime()
  let days = Math.floor(uptimeSec / 86400)
  let hrs = Math.floor((uptimeSec % 86400) / 3600)
  let mins = Math.floor((uptimeSec % 3600) / 60)
  let secs = Math.floor(uptimeSec % 60)

  let header = `> ╭══〘 *sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ* 〙 ══⊷❍
> ┃✯╭──────────────
> ┃✯│➣ *ᴏᴡɴᴇʀ:* *sᴛᴏʀᴍ x*
> ┃✯│➣ *ᴜsᴇʀ:* ${pushuser}
> ┃✯│➣ *ᴍᴏᴅᴇ:* ${mode}
> ┃✯│➣ *ʀᴀᴍ:* ${ramUsed} ᴍʙ ᴏғ ${ramTotal} ɢʙ
> ┃✯│➣ *ᴄᴏᴍᴍᴀɴᴅs:* 91
> ┃✯│➣ *ᴠᴇʀsɪᴏɴ:* 3.0.0
> ┃✯│➣ *ᴅᴀᴛᴇ:* ${dateStr}
> ┃✯│➣ *ᴜᴘᴛɪᴍᴇ:* ${days}d ${hrs}h ${mins}m ${secs}s
> ┃✯│➣ *ᴘʀᴇғɪx:* ${prefix}
> ┃✯│➣ *ᴅᴀʏ:* ${dayName}
> ┃✯╰───────────────
> ╰═══════════════════⊷❍`

  let menu = `${header}

> ╭════〘 *ᴜᴛɪʟɪᴛʏ-ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ᴜᴛɪʟɪᴛʏ ᴛᴏᴏʟs\`*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ᴛᴇxᴛ / ᴄᴀʟᴄᴜʟᴀᴛᴏʀ ᴛᴏᴏʟs* 〙════⊷❍
> ┃✯│→ *\`ᴄᴀʟᴄ & ᴛᴇxᴛ\`*
> ┃✯│➣ ${prefix} *ᴄᴀʟᴄᴜʟᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ᴄᴀʟᴄ2*
> ┃✯│➣ ${prefix} *ᴍᴀᴛʜ*
> ┃✯│➣ ${prefix} *ᴛʀᴀɴsʟᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ᴛʀᴀɴsʟᴀᴛᴇ2*
> ┃✯│➣ ${prefix} *ᴛʀᴀɴsʟᴀᴛᴇ3*
> ┃✯│➣ ${prefix} *sᴛʏʟᴇᴛᴇxᴛ*
> ┃✯│➣ ${prefix} *sᴛʏʟᴇ*
> ┃✯│➣ ${prefix} *ғᴀɴᴄʏ*
> ┃✯│➣ ${prefix} *ᴢᴀʟɢᴏ*
> ┃✯│➣ ${prefix} *ᴜᴘsɪᴅᴇᴅᴏᴡɴ*
> ┃✯│➣ ${prefix} *ʀᴇᴠᴇʀsᴇ*
> ┃✯│➣ ${prefix} *ᴛᴇxᴛ-ɢʟᴏᴡ*
> ┃✯│➣ ${prefix} *ɴᴇᴏɴ-ᴛᴇxᴛ*
> ┃✯│➣ ${prefix} *ɪɴᴠɪsɪʙʟᴇ-ᴛᴇxᴛ*
> ┃✯│➣ ${prefix} *ᴇᴍᴏᴊɪ*
> ┃✯│➣ ${prefix} *ᴇᴍᴏᴊɪᴍɪx2*
> ┃✯│➣ ${prefix} *ʀᴇᴀᴅᴍᴏʀᴇ*
> ┃✯│➣ ${prefix} *ᴜɴɪᴛᴄᴏɴᴠᴇʀᴛ*
> ┃✯│➣ ${prefix} *ᴄᴜʀʀᴇɴᴄʏ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ᴄᴏɴᴠᴇʀᴛᴇʀ ᴛᴏᴏʟs* 〙════⊷❍
> ┃✯│→ *\`ᴄᴏɴᴠᴇʀᴛ\`*
> ┃✯│➣ ${prefix} *ʙᴀsᴇ64*
> ┃✯│➣ ${prefix} *ʙɪɴᴀʀʏ*
> ┃✯│➣ ${prefix} *ʜᴀsʜ*
> ┃✯│➣ ${prefix} *ʜᴀsʜ-ɢᴇɴ*
> ┃✯│➣ ${prefix} *ᴍᴅ5*
> ┃✯│➣ ${prefix} *sʜᴀ256*
> ┃✯│➣ ${prefix} *ʜᴇx2ᴛᴇxᴛ*
> ┃✯│➣ ${prefix} *ᴛᴏᴜʀʟ*
> ┃✯│➣ ${prefix} *ᴛᴏɪᴍᴀɢᴇ*
> ┃✯│➣ ${prefix} *ᴛᴏɪᴍɢ*
> ┃✯│➣ ${prefix} *ᴛᴏᴀᴜᴅɪᴏ*
> ┃✯│➣ ${prefix} *ᴛᴏᴀᴜᴅɪᴏs*
> ┃✯│➣ ${prefix} *ᴛᴏᴍᴘ3-2*
> ┃✯│➣ ${prefix} *ᴛᴏᴘᴅғ*
> ┃✯│➣ ${prefix} *ᴛᴛs*
> ┃✯│➣ ${prefix} *ᴛᴛs2*
> ┃✯│➣ ${prefix} *ᴛᴛsᴀᴜᴅɪᴏ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ɪɴғᴏ / ʟᴏᴏᴋᴜᴘ ᴛᴏᴏʟs* 〙════⊷❍
> ┃✯│→ *\`ʟᴏᴏᴋᴜᴘ\`*
> ┃✯│➣ ${prefix} *ᴡᴇᴀᴛʜᴇʀ*
> ┃✯│➣ ${prefix} *ᴡᴇᴀᴛʜᴇʀ2*
> ┃✯│➣ ${prefix} *ᴡɪᴋɪ*
> ┃✯│➣ ${prefix} *ᴡɪᴋɪ2*
> ┃✯│➣ ${prefix} *ᴡʜᴏɪs*
> ┃✯│➣ ${prefix} *ᴡʜᴏɪs2*
> ┃✯│➣ ${prefix} *ɪᴘ-ɪɴғᴏ*
> ┃✯│➣ ${prefix} *ɪᴘʟᴏᴏᴋᴜᴘ*
> ┃✯│➣ ${prefix} *ɪᴘᴅʀᴏɴᴇ*
> ┃✯│➣ ${prefix} *ᴅɴs-ʟᴏᴏᴋᴜᴘ*
> ┃✯│➣ ${prefix} *ᴘᴏʀᴛsᴄᴀɴ*
> ┃✯│➣ ${prefix} *ᴘᴏʀᴛsᴄᴀɴ2*
> ┃✯│➣ ${prefix} *ssʟ-ᴄʜᴇᴄᴋ*
> ┃✯│➣ ${prefix} *ɢᴇᴛᴊɪᴅs*
> ┃✯│➣ ${prefix} *ᴊɪᴅ*
> ┃✯│➣ ${prefix} *ᴛᴇᴍᴘᴍᴀɪʟ*
> ┃✯│➣ ${prefix} *ᴛᴇᴍᴘᴍᴀɪʟ2*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ǫʀ / ʟɪɴᴋ ᴛᴏᴏʟs* 〙════⊷❍
> ┃✯│→ *\`ǫʀ & ʟɪɴᴋ\`*
> ┃✯│➣ ${prefix} *ǫʀ*
> ┃✯│➣ ${prefix} *ǫʀ2*
> ┃✯│➣ ${prefix} *ǫʀsᴄᴀɴ*
> ┃✯│➣ ${prefix} *sʜᴏʀᴛᴇɴ*
> ┃✯│➣ ${prefix} *sʜᴏʀᴛ2*
> ┃✯│➣ ${prefix} *ᴜɴsʜᴏʀᴛ*
> ┃✯│➣ ${prefix} *ᴜʀʟ*
> ┃✯│➣ ${prefix} *sᴄʀᴇᴇɴsʜᴏᴛ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *sʏsᴛᴇᴍ / ʙᴏᴛ ᴜᴛɪʟɪᴛʏ* 〙════⊷❍
> ┃✯│→ *\`sʏsᴛᴇᴍ\`*
> ┃✯│➣ ${prefix} *ᴘɪɴɢ*
> ┃✯│➣ ${prefix} *ᴘɪɴɢ2*
> ┃✯│➣ ${prefix} *ᴘɪɴɢ3*
> ┃✯│➣ ${prefix} *ᴘɪɴɢ4*
> ┃✯│➣ ${prefix} *sᴘᴇᴇᴅᴛᴇsᴛ*
> ┃✯│➣ ${prefix} *ᴄᴘᴜ*
> ┃✯│➣ ${prefix} *ᴅɪsᴋ*
> ┃✯│➣ ${prefix} *ᴅɪsᴋɪɴғᴏ*
> ┃✯│➣ ${prefix} *ʙᴀᴛᴛᴇʀʏ*
> ┃✯│➣ ${prefix} *ᴅᴇᴠɪᴄᴇ*
> ┃✯│➣ ${prefix} *ᴘʟᴀᴛғᴏʀᴍ*
> ┃✯│➣ ${prefix} *ᴜᴘᴛɪᴍᴇ*
> ┃✯│➣ ${prefix} *ᴜᴘᴛɪᴍᴇ2*
> ┃✯│➣ ${prefix} *ʀᴜɴᴛɪᴍᴇ2*
> ┃✯│➣ ${prefix} *ᴘᴀss-ɢᴇɴ*
> ┃✯│➣ ${prefix} *ᴘᴀss-sᴛʀᴇɴɢᴛʜ*
> ┃✯│➣ ${prefix} *ᴘᴀssᴡᴏʀᴅ-ᴀᴜᴅɪᴛ*
> ┃✯│➣ ${prefix} *ʀᴀɴᴅᴏᴍ*
> ┃✯│➣ ${prefix} *ᴅɪᴄᴇ2*
> ┃✯│➣ ${prefix} *ᴄᴏɪɴғʟɪᴘ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ʀᴇᴍɪɴᴅᴇʀ / ᴍɪsᴄ ᴜᴛɪʟɪᴛʏ* 〙════⊷❍
> ┃✯│→ *\`ʀᴇᴍɪɴᴅᴇʀ\`*
> ┃✯│➣ ${prefix} *ʀᴇᴍɪɴᴅ*
> ┃✯│➣ ${prefix} *ʀᴇᴍɪɴᴅᴇʀ*
> ┃✯│➣ ${prefix} *sᴄʜᴇᴅᴜʟᴇ*
> ┃✯│➣ ${prefix} *sᴄʜᴇᴅᴜʟᴇᴅ*
> ┃✯│➣ ${prefix} *sʟᴇᴇᴘ-ᴛɪᴍᴇʀ*
> ┃✯│➣ ${prefix} *ᴄᴏᴜɴᴛᴅᴏᴡɴ*
> ┃✯│➣ ${prefix} *ᴛɪᴍᴇ*
> ┃✯│➣ ${prefix} *ᴅᴀᴛᴇ*
> ┃✯│➣ ${prefix} *ᴡᴏʀʟᴅᴄʟᴏᴄᴋ*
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
    if(incoming?.key){
      for(const emoji of ["⏳️","🎗"]){
        try{ await sock.sendMessage(chatId, { react: { text: emoji, key: incoming.key } }); await sleep(300) }catch{}
      }
    }
  }catch{}

  try{
    const imgBuf = await getMenuImage()
    if(imgBuf){
      await sock.sendMessage(chatId, { image: imgBuf, caption: menu, contextInfo }, { quoted: quotedMsg })
      return
    }
  }catch{}

  try{
    await sock.sendMessage(chatId, { text: menu, contextInfo }, { quoted: quotedMsg })
    return
  }catch{}

  try{
    await sock.sendMessage(chatId, { text: menu }, { quoted: quotedMsg })
  }catch{}

  }catch(e){
    try{ await sock.sendMessage(chatId, { text: "STORM CYBER MD MENU - try again" }, { quoted: quotedMsg }) }catch{}
  }
  }
}
}
