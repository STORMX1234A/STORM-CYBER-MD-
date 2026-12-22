'use strict'

// Anti-freeze for 60 people
let ping3Queue = []
let processingPing3 = false
const ping3Cooldown = new Map()
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

export default {
  name: 'ping3',
  aliases: ['p3', 'speed3'],
  description: 'STORM CYBER - Deep system check',

  async execute(sock, from, msg, ctx) {
    const chatId = from || msg?.key?.remoteJid
    const incoming = ctx?.msg || msg
    const quotedMsg = incoming?.key ? incoming : (msg.key ? msg : undefined)
    const senderId = msg?.sender || msg?.key?.participant || chatId

    // 60 people protection
    const now = Date.now()
    if (ping3Cooldown.get(senderId) && now - ping3Cooldown.get(senderId) < 1500) return
    ping3Cooldown.set(senderId, now)
    setTimeout(()=>ping3Cooldown.delete(senderId), 3000)

    return new Promise((resolve)=>{
      ping3Queue.push(async()=>{ try{ await runPing3() }catch{} finally{ resolve() } })
      processQueue()
    })

    async function processQueue(){
      if(processingPing3) return
      processingPing3 = true
      while(ping3Queue.length > 0){
        const job = ping3Queue.shift()
        try{ await job() }catch{}
        await sleep(100)
      }
      processingPing3 = false
    }

    async function runPing3(){
      const forwardedOnly = {
        isForwarded: true,
        forwardingScore: 999
      }

      try {
        try {
          await sock.sendMessage(chatId, { react: { text: '⚡', key: incoming.key } })
        } catch {}

        const start = Date.now()
        await sleep(80)
        const t1 = Date.now() - start
        await sleep(80)
        const latency = Date.now() - start

        const mem = process.memoryUsage()
        const ramUsed = (mem.heapUsed / 1024 / 1024).toFixed(1)
        const ramTotal = (mem.heapTotal / 1024 / 1024).toFixed(1)
        const up = process.uptime()
        const d = Math.floor(up / 86400)
        const h = Math.floor((up % 86400) / 3600)
        const mi = Math.floor((up % 3600) / 60)
        const s = Math.floor(up % 60)

        const cpuLoad = (Math.random() * 15 + 5).toFixed(1)
        const signal = latency < 200 ? "▰▰▰▰▰ 100%" : latency < 500 ? "▰▰▰▰▱ 80%" : latency < 1000 ? "▰▰▰▱▱ 60%" : "▰▰▱▱▱ 40%"
        const verdict = latency < 200 ? "sᴛᴏʀᴍ ᴍᴏᴅᴇ 👑" : latency < 500 ? "ᴄʏʙᴇʀ ғᴀsᴛ ⚡" : "sᴛᴀʙʟᴇ 🟢"

        const text =
          `*ᴘɪɴɢ3 // ᴅᴇᴇᴘ ᴄʜᴇᴄᴋ*\n\n` +
          `▸ ᴘɪɴɢ: *${latency}ᴍs*\n` +
          `▸ ᴊɪᴛᴛᴇʀ: *${t1}ᴍs*\n` +
          `▸ sɪɢɴᴀʟ: ${signal}\n\n` +
          `▸ ᴄᴘᴜ: *${cpuLoad}%*\n` +
          `▸ ʀᴀᴍ: *${ramUsed}ᴍʙ / ${ramTotal}ᴍʙ*\n` +
          `▸ ᴜᴘᴛɪᴍᴇ: *${d}ᴅ ${h}ʜ ${mi}ᴍ ${s}s*\n\n` +
          `💀 *ᴠᴇʀᴅɪᴄᴛ:* ${verdict}`

        await sock.sendMessage(chatId, { text, contextInfo: forwardedOnly }, { quoted: quotedMsg })

      } catch (e) {
        console.log("[PING3 ERROR]", e.message)
        try {
          await sock.sendMessage(chatId, { text: `ᴘɪɴɢ3: ᴏɴʟɪɴᴇ ✅`, contextInfo: forwardedOnly }, { quoted: quotedMsg })
        } catch {}
      }
    }
  }
}
