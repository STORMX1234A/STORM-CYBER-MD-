'use strict'
import fs from 'fs'

let cachedImg = null
let cachedImgTime = 0
let isLoadingImg = false
let menuQueue = []
let processingQueue = false
const userCooldown = new Map()
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

function getLocalImage() {
  const paths = ['./assets/menuthumb.jpg','./assets/menu.jpg','./assets/menuthumb.png','./assets/menu.png']
  for (const p of paths) {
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

    // FIX: was 5s timeout = always aborted on slow Termux. Now 20s + 3 retries, same link
    let lastErr = null
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 20000)
        const res = await fetch('https://files.catbox.moe/pznw3z.jpg', { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0' } })
        clearTimeout(timeout)
        if (!res.ok) throw new Error(`Image HTTP ${res.status}`)
        const buf = Buffer.from(await res.arrayBuffer())
        if (!buf.length || buf.length > 800 * 1024) return null
        cachedImg = buf
        cachedImgTime = Date.now()
        return buf
      } catch (e) {
        lastErr = e
        console.log(`[BUG MENU] Image fetch attempt ${attempt}/3 failed:`, e.message)
        if (attempt < 3) await sleep(1000)
      }
    }
    console.log('[BUG MENU] Image fetch failed:', lastErr?.message)
    return null
  } catch (e) {
    console.log('[BUG MENU] Image fetch failed:', e.message)
    return null
  } finally { isLoadingImg = false }
}
preloadImage()

async function getMenuImage() {
  if (cachedImg && Date.now() - cachedImgTime < 3600000) return cachedImg
  return await preloadImage()
}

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

export default {
  name: 'bug-menu',
  alias: ['bugmenu'],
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
      menuQueue.push(async () => { try { await runMenu() } catch (e) {} finally { resolve() } })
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
        const up = process.uptime()
        const d = Math.floor(up / 86400)
        const h = Math.floor((up % 86400) / 3600)
        const mm = Math.floor((up % 3600) / 60)
        const s = Math.floor(up % 60)
        const usedRam = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
        const nowD = new Date()
        const date = `${String(nowD.getDate()).padStart(2,'0')}/${String(nowD.getMonth()+1).padStart(2,'0')}/${nowD.getFullYear()}`
        const day = nowD.toLocaleDateString('en-US', { weekday: 'long' })
        const prefix = getRealPrefix(ctx, m)
        const botMode = global.publicMode ? 'public' : global.selfMode ? 'self' : 'private'
        const pushuser = ctx?.msg?.pushName || m.pushName || 'User'
        // SAME BORDER EVERYWHERE = SAME BOX SIZE
        const text = `> ╭══〘 *sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ* 〙 ══⊷❍
> ┃✯╭──────────────
> ┃✯│➣ *ᴏᴡɴᴇʀ:* sᴛᴏʀᴍ x
> ┃✯│➣ *ᴜsᴇʀ:* ${pushuser}
> ┃✯│➣ *ᴍᴏᴅᴇ:* ${botMode}
> ┃✯│➣ *sᴇʀᴠᴇʀ:* sᴛᴏʀᴍ ᴄʟᴏᴜᴅ
> ┃✯│➣ *ʀᴀᴍ:* ${usedRam} ᴍʙ ᴏғ 36 ɢʙ
> ┃✯│➣ *ᴄᴏᴍᴍᴀɴᴅs:* 2
> ┃✯│➣ *ᴠᴇʀsɪᴏɴ:* ᴠ3.0.0 sᴛᴀʙʟᴇ
> ┃✯│➣ *ᴅᴀᴛᴇ:* ${date}
> ┃✯│➣ *ᴜᴘᴛɪᴍᴇ:* ${d}d ${h}h ${mm}m ${s}s
> ┃✯│➣ *sᴛᴀᴛᴜs:* ᴏɴʟɪɴᴇ
> ┃✯│➣ *ᴘʀᴇғɪx:* ${prefix}
> ┃✯│➣ *ᴅᴀʏ:* ${day}
> ┃✯╰───────────────
> ╰═══════════════════⊷❍

> ╭════〘 *ʙᴜɢ-ᴍᴇɴᴜ* 〙════⊷❍
> ┃✯│→ *\`ʙᴜɢ ᴏɴʟʏ\`*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍

> ╭════〘 *ʙᴜɢ* 〙════⊷❍
> ┃✯│→ *\`ʙᴜɢ\`*
> ┃✯│➣ ${prefix} *ᴀɴᴅʀᴏ-ʙᴜɢ*
> ┃✯│➣ ${prefix} *ɢʀᴏᴜᴘ-ʙᴜɢ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍
> *© ᴘᴏᴡᴇʀᴇᴅ ʙʏ _sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ_*`
        const contextInfo = {
          isForwarded: true,
          forwardingScore: 999,
          forwardedNewsletterMessageInfo: {
            newsletterJid: jid,
            newsletterName: 'sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ',
            serverMessageId: 145
          }
        }

        // REACT - SAME 2 EMOJIS
        try {
          if (incoming?.key) {
            for (const emoji of ["⏳️","🎗"]) {
              try { await sock.sendMessage(chatId, { react: { text: emoji, key: incoming.key } }); await sleep(300) } catch {}
            }
          }
        } catch {}

        const imgBuf = await getMenuImage()
        if (imgBuf) {
          try {
            await sock.sendMessage(chatId, { image: imgBuf, caption: text, contextInfo }, { quoted: quotedMsg })
            return
          } catch (e) { console.log('[BUG MENU] Image send failed:', e.message) }
        }

        try {
          await sock.sendMessage(chatId, { text, contextInfo }, { quoted: quotedMsg })
          return
        } catch (e) { console.log('[BUG MENU] Text send failed:', e.message) }

        await sock.sendMessage(chatId, { text }, { quoted: quotedMsg })
      } catch (e) { console.log('[BUG MENU] Error:', e) }
    }
  }
}
