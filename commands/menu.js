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
function getLocalImage() {
  const tries = ['./assets/menuthumb.jpg', './assets/menu.jpg', './assets/menuthumb.png', './assets/menu.png']
  for (const p of tries) {
    try {
      if (fs.existsSync(p)) {
        const stat = fs.statSync(p)
        if (stat.size > 0 && stat.size < 800 * 1024) return fs.readFileSync(p)
      }
    } catch {}
  }
  return null
}
async function preloadImage() {
  if (cachedImg) return cachedImg
  if (isLoadingImg) return cachedImg
  isLoadingImg = true
  try {
    const local = getLocalImage()
    if (local) { cachedImg = local; cachedImgTime = Date.now(); isLoadingImg = false; return cachedImg }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 4000)
    const res = await fetch("https://files.catbox.moe/pznw3z.jpg", { signal: controller.signal })
    clearTimeout(timeout)
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length > 0 && buf.length < 800 * 1024) { cachedImg = buf; cachedImgTime = Date.now() }
    }
  } catch {}
  isLoadingImg = false
  return cachedImg
}
preloadImage()
async function getMenuImage() {
  if (cachedImg && (Date.now() - cachedImgTime) < 3600000) return cachedImg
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
        const mm = j.mode || j.data?.mode || j.botMode
        if (mm && ["public", "private", "self"].includes(String(mm).toLowerCase())) return String(mm).toUpperCase()
      }
    }
  } catch {}
  return global.botMode || global.mode || "PUBLIC"
}
export default {
  name: "menu",
  alias: ["menu"],
  execute: async (sock, m, ctx) => {
    const chatId = m.chat || m.key?.remoteJid || m.from
    const senderId = m.sender || m.key?.participant || chatId
    const incoming = ctx?.msg || m
    const quotedMsg = incoming?.key ? incoming : (m.key ? m : undefined)
    const jid = "120363414065055650@newsletter"
    const now = Date.now()
    const last = userCooldown.get(senderId) || 0
    if (now - last < 2000) return
    userCooldown.set(senderId, now)
    setTimeout(() => userCooldown.delete(senderId), 5000)
    return new Promise((resolve) => {
      menuQueue.push(async () => {
        try { await runMenu() } catch {} finally { resolve() }
      })
      processQueue()
    })
    async function processQueue() {
      if (processingQueue) return
      processingQueue = true
      while (menuQueue.length > 0) {
        const job = menuQueue.shift()
        try { await job() } catch {}
        await sleep(150)
      }
      processingQueue = false
    }
    async function runMenu() {
      try {
        let botNum = (sock.user?.id?.split(":")[0]?.split("@")[0] || "").replace(/[^0-9]/g, "")
        let prefix = getRealPrefix(ctx, m)
        let mode = getRealMode(botNum)
        let modeDisplay = mode === "PUBLIC" ? "🌎 Public" : mode === "PRIVATE" ? "🔒 Private" : mode === "SELF" ? "👤 Self" : mode
        let ram = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
        let ramTotal = (os.totalmem() / 1024 / 1024 / 1024).toFixed(0)
        let d = new Date()
        let dateStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
        let dayName = d.toLocaleDateString('en-US', { weekday: 'long' })
        let uptimeSec = process.uptime()
        let days = Math.floor(uptimeSec / 86400)
        let hrs = Math.floor((uptimeSec % 86400) / 3600)
        let mins = Math.floor((uptimeSec % 3600) / 60)
        let secs = Math.floor(uptimeSec % 60)
        let header = `> ╭══〘 *sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ* 〙 ══⊷❍
> ┃✯╭──────────────
> ┃✯│➣ *ᴏᴡɴᴇʀ:* *sᴛᴏʀᴍ x*
> ┃✯│➣ *ᴍᴏᴅᴇ:* ${modeDisplay}
> ┃✯│➣ *ʀᴀᴍ:* ${ram} ᴍʙ ᴏғ ${ramTotal} ɢʙ
> ┃✯│➣ *ᴄᴏᴍᴍᴀɴᴅs:* 5
> ┃✯│➣ *ᴠᴇʀsɪᴏɴ:* 3.0.0
> ┃✯│➣ *ᴅᴀᴛᴇ:* ${dateStr}
> ┃✯│➣ *ᴜᴘᴛɪᴍᴇ:* ${days}d ${hrs}h ${mins}m ${secs}s
> ┃✯│➣ *ᴘʀᴇғɪx:* ${prefix}
> ┃✯│➣ *ᴅᴀʏ:* ${dayName}
> ┃✯╰───────────────
> ╰═══════════════════⊷❍`
        let menu = `${header}
> ╭════〘 *ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│
> ┃✯│➣ ${prefix} *ᴍᴀɪɴ-ᴍᴇɴᴜ*
> ┃✯│ → *\`ᵗʸᵖᵉ ᵐᵃⁱⁿ⁻ᵐᵉⁿᵘ ᵗᵒ ˢᵉᵉ ᶜᵃᵗᵉᵍᵒʳʸ ˢᵉˡᵉᶜᵗⁱᵒⁿ\`*
> ┃✯│
> ┃✯│➣ ${prefix} *ʙᴜɢ-ᴍᴇɴᴜ*
> ┃✯│ →*\` ᵗʸᵖᵉ ᵇᵘᵍ⁻ᵐᵉⁿᵘ ᵗᵒ ˢᵉᵉ ᵇᵘᵍ ˢᵉˡᵉᶜᵗⁱᵒⁿ\`*
> ┃✯│
> ┃✯│➣ ${prefix} *ᴍᴇɴᴜ-sᴛʏʟᴇ*
> ┃✯│ →*\` ᵗʸᵖᵉ ᵐᵉⁿᵘˢᵗʸˡᵉ ᵗᵒ ᶜʰᵃⁿᵍᵉ ˢᵗʸˡᵉ\`*
> ┃✯│
> ┃✯│➣ ${prefix} *ᴀʟʟ-ᴍᴇɴᴜ*
> ┃✯│ →*\` ᵗʸᵖᵉ ᵃˡˡ⁻ᵐᵉⁿᵘ ᵗᵒ ˢᵉᵉ ᵃˡˡ ᶜᵐᵈˢ\`*
> ┃✯│
> ┃✯│➣ ${prefix} *ʙᴏᴛ-ʜᴜʙ*
> ┃✯│ →*\` ᵗʸᵖᵉ ᵇᵒᵗ⁻ʰᵘᵇ ᵗᵒ ᵒᵖᵉⁿ ᵇᵒᵗ ʰᵘᵇ\`*
> ┃✯│
> ┃✯╰───────────────────❍
> ╰════════════════════⊷❍
> *© ᴘᴏᴡᴇʀᴇᴅ ʙʏ _sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ_*`
        let menuStyle = 'classic'
        try {
          if (botNum) {
            const styleFile = path.resolve(process.cwd(), 'database', `menu_style_${botNum}.json`)
            if (fs.existsSync(styleFile)) {
              const savedStyle = JSON.parse(fs.readFileSync(styleFile, 'utf8'))
              if (['classic', 'boxes', 'buttons', 'list'].includes(savedStyle.style)) {
                menuStyle = savedStyle.style
              }
            }
          }
        } catch (e) {
          console.error('[MENU STYLE LOAD]', e.message)
        }
        const menuEntries = [
          { label: 'Main Menu', command: 'main-menu', description: 'Choose command categories' },
          { label: 'Bug Menu', command: 'bug-menu', description: 'Open bug commands' },
          { label: 'Menu Style', command: 'menu-style', description: 'Change menu appearance' },
          { label: 'All Commands', command: 'all-menu', description: 'View all commands' },
          { label: 'Bot Hub', command: 'bot-hub', description: 'Open the bot hub' }
        ]
        if (menuStyle === 'boxes') {
          menu = `${header}
╭━━━〔 MENU SELECTION 〕━━━
┃
${menuEntries.map(item => `┃ ▸ ${prefix} ${item.command}\n┃   ${item.description}`).join('\n┃\n')}
┃
╰━━━━━━━━━━━━━━━━━━━━
© POWERED BY STORM CYBER MD`
        }
        if (menuStyle === 'buttons' || menuStyle === 'list') {
          const interactiveBody = `${header}\n\nSelect an option below to continue.`
          let interactiveButtons
          if (menuStyle === 'buttons') {
            interactiveButtons = menuEntries.map(item => ({
              name: 'quick_reply',
              buttonParamsJson: JSON.stringify({
                display_text: item.label,
                id: `${prefix}${item.command}`
              })
            }))
          } else {
            interactiveButtons = [{
              name: 'single_select',
              buttonParamsJson: JSON.stringify({
                title: 'Open menu',
                sections: [{
                  title: 'STORM CYBER MD',
                  rows: menuEntries.map(item => ({
                    title: item.label,
                    description: item.description,
                    id: `${prefix}${item.command}`
                  }))
                }]
              })
            }]
          }
          try {
            await sock.sendMessage(chatId, {
              viewOnceMessage: {
                message: {
                  interactiveMessage: {
                    body: { text: interactiveBody },
                    footer: { text: '© STORM CYBER MD' },
                    header: {
                      title: 'STORM CYBER MD',
                      subtitle: 'Menu',
                      hasMediaAttachment: false
                    },
                    nativeFlowMessage: {
                      buttons: interactiveButtons,
                      messageParamsJson: ''
                    }
                  }
                }
              }
            }, { quoted: quotedMsg })
            return
          } catch (e) {
            console.error('[MENU INTERACTIVE FALLBACK]', e.message)
          }
        }
        const contextInfo = {
          isForwarded: true,
          forwardingScore: 999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: jid,
            newsletterName: "sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ",
            serverMessageId: 145
          }
        }
        try {
          if (incoming?.key) {
            for (const emoji of ["⏳️", "🎗"]) {
              try { await sock.sendMessage(chatId, { react: { text: emoji, key: incoming.key } }); await sleep(300) } catch {}
            }
          }
        } catch {}
        try {
          const imgBuf = await getMenuImage()
          if (imgBuf) {
            await sock.sendMessage(chatId, { image: imgBuf, caption: menu, contextInfo }, { quoted: quotedMsg })
            return
          }
        } catch {}
        try {
          await sock.sendMessage(chatId, { text: menu, contextInfo }, { quoted: quotedMsg })
          return
        } catch {}
        try {
          await sock.sendMessage(chatId, { text: menu }, { quoted: quotedMsg })
        } catch {}
      } catch (e) {
        try { await sock.sendMessage(chatId, { text: "STORM CYBER MD MENU - try again" }, { quoted: quotedMsg }) } catch {}
      }
    }
  }
}
