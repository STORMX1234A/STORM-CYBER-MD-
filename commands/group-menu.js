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
const GROUP_MENU_CMDS = [
  "add","kick","kickall","kickadmin","promote","promote2","demote","demote2","invite","link","revoke","gcid","gdesc","gc-icon","setppgroup","creategroup","leave2","join","out","freezegc","nukegc","takegcowner","trackgcowner","take-gc","groupinfo","groupstats","setrules","getrules","demoteall","promoteall","listadmins","admins",
  "autoapprove","autokickbot","automute","autounmute","autoreply","acceptall","rejectall","requests","autolike","autoreact","autotyping","admintracker","autoapprove2","autodelete","autoantilink","autowelcome","autogoodbye","autosetname",
  "antibot","antibug","anticall","antidelete","antidemote","antigroupmention","antigroupstatus","antilink","antilink2","antipromote","antiword","lock2","lock","unlock","close","open","antilink3","antifake","antispam","antisticker","antiaudio","antiviewonce","antishare","antiflood","antibadword","notenuke",
  "mute","mute2","unmute","unmute2","warn","warnings","warnlist","warnstatus","resetwarn","ban","ban2","unban","unban2","listinactive","listonline","list-users","inactive","markuser","kickinactive","removeinactive","topactive","activelist","topmembers","msgs","msgs2","checkactive","user-id","userid","users",
  "setwelcome","setgoodbye","setwarnlimit","welcome","goodbye","rules","gstatus","setdesc","setgname",
  "hidetag","hidetag2","tag","tagadmin","tagall","tagall2","mention","tagall3","tagonline","taginactive","tagalladmin","tagmembers"
]
function getRealCmdCount() { return GROUP_MENU_CMDS.length }
export default {
  name: "group-menu",
  alias: ["group-menu"],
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
        let totalCmds = getRealCmdCount()
        let ramUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)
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
> ┃✯│➣ *ʀᴀᴍ:* ${ramUsed} ᴍʙ ᴏғ ${ramTotal} ɢʙ
> ┃✯│➣ *ᴄᴏᴍᴍᴀɴᴅs:* ${totalCmds}
> ┃✯│➣ *ᴠᴇʀsɪᴏɴ:* 3.0.0
> ┃✯│➣ *ᴅᴀᴛᴇ:* ${dateStr}
> ┃✯│➣ *ᴜᴘᴛɪᴍᴇ:* ${days}d ${hrs}h ${mins}m ${secs}s
> ┃✯│➣ *ᴘʀᴇғɪx:* ${prefix}
> ┃✯│➣ *ᴅᴀʏ:* ${dayName}
> ┃✯╰───────────────
> ╰═══════════════════⊷❍`
        let menu = `${header}
> ╭════〘 *ᴍᴀɴᴀɢᴇᴍᴇɴᴛ* 〙════⊷❍
> ┃✯│→ *\`ᴍᴀɴᴀɢᴇᴍᴇɴᴛ\`*
> ┃✯│➣ ${prefix} *ᴀᴅᴅ*
> ┃✯│➣ ${prefix} *ᴋɪᴄᴋ*
> ┃✯│➣ ${prefix} *ᴋɪᴄᴋᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴋɪᴄᴋᴀᴅᴍɪɴ*
> ┃✯│➣ ${prefix} *ᴘʀᴏᴍᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ᴘʀᴏᴍᴏᴛᴇ2*
> ┃✯│➣ ${prefix} *ᴅᴇᴍᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ᴅᴇᴍᴏᴛᴇ2*
> ┃✯│➣ ${prefix} *ɪɴᴠɪᴛᴇ*
> ┃✯│➣ ${prefix} *ʟɪɴᴋ*
> ┃✯│➣ ${prefix} *ʀᴇᴠᴏᴋᴇ*
> ┃✯│➣ ${prefix} *ɢᴄɪᴅ*
> ┃✯│➣ ${prefix} *ɢᴅᴇsᴄ*
> ┃✯│➣ ${prefix} *ɢᴄ-ɪᴄᴏɴ*
> ┃✯│➣ ${prefix} *sᴇᴛᴘᴘɢʀᴏᴜᴘ*
> ┃✯│➣ ${prefix} *ᴄʀᴇᴀᴛᴇɢʀᴏᴜᴘ*
> ┃✯│➣ ${prefix} *ʟᴇᴀᴠᴇ2*
> ┃✯│➣ ${prefix} *ᴊᴏɪɴ*
> ┃✯│➣ ${prefix} *ᴏᴜᴛ*
> ┃✯│➣ ${prefix} *ғʀᴇᴇᴢᴇɢᴄ*
> ┃✯│➣ ${prefix} *ɴᴜᴋᴇɢᴄ*
> ┃✯│➣ ${prefix} *ᴛᴀᴋᴇɢᴄᴏᴡɴᴇʀ*
> ┃✯│➣ ${prefix} *ᴛʀᴀᴄᴋɢᴄᴏᴡɴᴇʀ*
> ┃✯│➣ ${prefix} *ᴛᴀᴋᴇ-ɢᴄ*
> ┃✯│➣ ${prefix} *ɢʀᴏᴜᴘɪɴғᴏ*
> ┃✯│➣ ${prefix} *ɢʀᴏᴜᴘsᴛᴀᴛs*
> ┃✯│➣ ${prefix} *sᴇᴛʀᴜʟᴇs*
> ┃✯│➣ ${prefix} *ɢᴇᴛʀᴜʟᴇs*
> ┃✯│➣ ${prefix} *ᴅᴇᴍᴏᴛᴇᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴘʀᴏᴍᴏᴛᴇᴀʟʟ*
> ┃✯│➣ ${prefix} *ʟɪsᴛᴀᴅᴍɪɴs*
> ┃✯│➣ ${prefix} *ᴀᴅᴍɪɴs*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍
> ╭════〘 *ᴀᴜᴛᴏᴍᴀᴛɪᴏɴ* 〙════⊷❍
> ┃✯│→ *\`ᴀᴜᴛᴏᴍᴀᴛɪᴏɴ\`*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴀᴘᴘʀᴏᴠᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴋɪᴄᴋʙᴏᴛ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴍᴜᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴜɴᴍᴜᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏʀᴇᴘʟʏ*
> ┃✯│➣ ${prefix} *ᴀᴄᴄᴇᴘᴛᴀʟʟ*
> ┃✯│➣ ${prefix} *ʀᴇᴊᴇᴄᴛᴀʟʟ*
> ┃✯│➣ ${prefix} *ʀᴇǫᴜᴇsᴛs*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏʟɪᴋᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏʀᴇᴀᴄᴛ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴛʏᴘɪɴɢ*
> ┃✯│➣ ${prefix} *ᴀᴅᴍɪɴᴛʀᴀᴄᴋᴇʀ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴀᴘᴘʀᴏᴠᴇ2*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴅᴇʟᴇᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴀɴᴛɪʟɪɴᴋ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏᴡᴇʟᴄᴏᴍᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏɢᴏᴏᴅʙʏᴇ*
> ┃✯│➣ ${prefix} *ᴀᴜᴛᴏsᴇᴛɴᴀᴍᴇ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍
> ╭════〘 *ᴘʀᴏᴛᴇᴄᴛɪᴏɴ* 〙════⊷❍
> ┃✯│→ *\`ᴘʀᴏᴛᴇᴄᴛɪᴏɴ\`*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʙᴏᴛ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʙᴜɢ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴄᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴅᴇʟᴇᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴅᴇᴍᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪɢʀᴏᴜᴘᴍᴇɴᴛɪᴏɴ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪɢʀᴏᴜᴘsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʟɪɴᴋ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʟɪɴᴋ2*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴘʀᴏᴍᴏᴛᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴡᴏʀᴅ*
> ┃✯│➣ ${prefix} *ʟᴏᴄᴋ2*
> ┃✯│➣ ${prefix} *ʟᴏᴄᴋ*
> ┃✯│➣ ${prefix} *ᴜɴʟᴏᴄᴋ*
> ┃✯│➣ ${prefix} *ᴄʟᴏsᴇ*
> ┃✯│➣ ${prefix} *ᴏᴘᴇɴ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʟɪɴᴋ3*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪғᴀᴋᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪsᴘᴀᴍ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪsᴛɪᴄᴋᴇʀ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴀᴜᴅɪᴏ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪᴠɪᴇᴡᴏɴᴄᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪsʜᴀʀᴇ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪғʟᴏᴏᴅ*
> ┃✯│➣ ${prefix} *ᴀɴᴛɪʙᴀᴅᴡᴏʀᴅ*
> ┃✯│➣ ${prefix} *ɴᴏᴛᴇɴᴜᴋᴇ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍
> ╭════〘 *ᴍᴏᴅᴇʀᴀᴛɪᴏɴ* 〙════⊷❍
> ┃✯│→ *\`ᴍᴏᴅᴇʀᴀᴛɪᴏɴ\`*
> ┃✯│➣ ${prefix} *ᴍᴜᴛᴇ*
> ┃✯│➣ ${prefix} *ᴍᴜᴛᴇ2*
> ┃✯│➣ ${prefix} *ᴜɴᴍᴜᴛᴇ*
> ┃✯│➣ ${prefix} *ᴜɴᴍᴜᴛᴇ2*
> ┃✯│➣ ${prefix} *ᴡᴀʀɴ*
> ┃✯│➣ ${prefix} *ᴡᴀʀɴɪɴɢs*
> ┃✯│➣ ${prefix} *ᴡᴀʀɴʟɪsᴛ*
> ┃✯│➣ ${prefix} *ᴡᴀʀɴsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *ʀᴇsᴇᴛᴡᴀʀɴ*
> ┃✯│➣ ${prefix} *ʙᴀɴ*
> ┃✯│➣ ${prefix} *ʙᴀɴ2*
> ┃✯│➣ ${prefix} *ᴜɴʙᴀɴ*
> ┃✯│➣ ${prefix} *ᴜɴʙᴀɴ2*
> ┃✯│➣ ${prefix} *ʟɪsᴛɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ʟɪsᴛᴏɴʟɪɴᴇ*
> ┃✯│➣ ${prefix} *ʟɪsᴛ-ᴜsᴇʀs*
> ┃✯│➣ ${prefix} *ɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴍᴀʀᴋᴜsᴇʀ*
> ┃✯│➣ ${prefix} *ᴋɪᴄᴋɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ʀᴇᴍᴏᴠᴇɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴛᴏᴘᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴀᴄᴛɪᴠᴇʟɪsᴛ*
> ┃✯│➣ ${prefix} *ᴛᴏᴘᴍᴇᴍʙᴇʀs*
> ┃✯│➣ ${prefix} *ᴍsɢs*
> ┃✯│➣ ${prefix} *ᴍsɢs2*
> ┃✯│➣ ${prefix} *ᴄʜᴇᴄᴋᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴜsᴇʀ-ɪᴅ*
> ┃✯│➣ ${prefix} *ᴜsᴇʀɪᴅ*
> ┃✯│➣ ${prefix} *ᴜsᴇʀs*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍
> ╭════〘 *sᴇᴛᴛɪɴɢs* 〙════⊷❍
> ┃✯│→ *\`ɢʀᴏᴜᴘ sᴇᴛᴛɪɴɢs\`*
> ┃✯│➣ ${prefix} *sᴇᴛᴡᴇʟᴄᴏᴍᴇ*
> ┃✯│➣ ${prefix} *sᴇᴛɢᴏᴏᴅʙʏᴇ*
> ┃✯│➣ ${prefix} *sᴇᴛᴡᴀʀɴʟɪᴍɪᴛ*
> ┃✯│➣ ${prefix} *ᴡᴇʟᴄᴏᴍᴇ*
> ┃✯│➣ ${prefix} *ɢᴏᴏᴅʙʏᴇ*
> ┃✯│➣ ${prefix} *ʀᴜʟᴇs*
> ┃✯│➣ ${prefix} *ɢsᴛᴀᴛᴜs*
> ┃✯│➣ ${prefix} *sᴇᴛᴅᴇsᴄ*
> ┃✯│➣ ${prefix} *sᴇᴛɢɴᴀᴍᴇ*
> ┃✯╰─────────────────❍
> ╰══════════════════⊷❍
> ╭════〘 *ᴛᴀɢ* 〙════⊷❍
> ┃✯│→ *\`ᴛᴀɢ ᴀʟʟ\`*
> ┃✯│➣ ${prefix} *ʜɪᴅᴇᴛᴀɢ*
> ┃✯│➣ ${prefix} *ʜɪᴅᴇᴛᴀɢ2*
> ┃✯│➣ ${prefix} *ᴛᴀɢ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀᴅᴍɪɴ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀʟʟ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀʟʟ2*
> ┃✯│➣ ${prefix} *ᴍᴇɴᴛɪᴏɴ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀʟʟ3*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴏɴʟɪɴᴇ*
> ┃✯│➣ ${prefix} *ᴛᴀɢɪɴᴀᴄᴛɪᴠᴇ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴀʟʟᴀᴅᴍɪɴ*
> ┃✯│➣ ${prefix} *ᴛᴀɢᴍᴇᴍʙᴇʀs*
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
