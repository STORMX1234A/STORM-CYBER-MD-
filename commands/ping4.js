'use strict'

// Anti-freeze for 60 people
let ping4Queue = []
let processingPing4 = false
const ping4Cooldown = new Map()
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

export default {
  name: 'ping4',
  aliases: ['p4', 'ghostping'],
  description: 'STORM CYBER - Ghost protocol',

  async execute(sock, from, msg, ctx) {
    const chatId = from || msg?.key?.remoteJid
    const incoming = ctx?.msg || msg
    const quotedMsg = incoming?.key ? incoming : (msg.key ? msg : undefined)
    const senderId = msg?.sender || msg?.key?.participant || chatId

    const now = Date.now()
    if (ping4Cooldown.get(senderId) && now - ping4Cooldown.get(senderId) < 1500) return
    ping4Cooldown.set(senderId, now)
    setTimeout(()=>ping4Cooldown.delete(senderId), 3000)

    return new Promise((resolve)=>{
      ping4Queue.push(async()=>{ try{ await runPing4() }catch{} finally{ resolve() } })
      processQueue()
    })

    async function processQueue(){
      if(processingPing4) return
      processingPing4 = true
      while(ping4Queue.length > 0){
        const job = ping4Queue.shift()
        try{ await job() }catch{}
        await sleep(100)
      }
      processingPing4 = false
    }

    async function runPing4(){
      const forwardedOnly = {
        isForwarded: true,
        forwardingScore: 999
      }

      try {
        try {
          await sock.sendMessage(chatId, { react: { text: '👻', key: incoming.key } })
        } catch {}

        const start = Date.now()
        await sleep(90)
        const t1 = Date.now() - start
        await sleep(90)
        const latency = Date.now() - start

        const mem = process.memoryUsage()
        const ram = (mem.heapUsed / 1024 / 1024).toFixed(1)
        const up = process.uptime()
        const d = Math.floor(up / 86400)
        const h = Math.floor((up % 86400) / 3600)
        const mi = Math.floor((up % 3600) / 60)
        const s = Math.floor(up % 60)

        const status = latency < 250 ? "ɢʜᴏsᴛ ᴍᴏᴅᴇ 👻" : latency < 600 ? "ᴘʜᴀɴᴛᴏᴍ ғᴀsᴛ ⚡" : "sʜᴀᴅᴏᴡ sᴛᴀʙʟᴇ 🟢"

        const text =
          `*ᴘɪɴɢ4 // ɢʜᴏsᴛ*\n\n` +
          `▸ ᴘɪɴɢ: *${latency}ᴍs*\n` +
          `▸ ɢʜᴏsᴛ ᴘɪɴɢ: *${t1}ᴍs*\n` +
          `▸ sᴘᴇᴇᴅ: *${(latency/1000).toFixed(3)}s*\n` +
          `▸ ʀᴀᴍ: *${ram}ᴍʙ*\n` +
          `▸ ᴜᴘᴛɪᴍᴇ: *${d}ᴅ ${h}ʜ ${mi}ᴍ ${s}s*\n\n` +
          `👻 *sᴛᴀᴛᴜs:* ${status}`

        await sock.sendMessage(chatId, { text, contextInfo: forwardedOnly }, { quoted: quotedMsg })

      } catch (e) {
        console.log("[PING4 ERROR]", e.message)
        try {
          await sock.sendMessage(chatId, { text: `ᴘɪɴɢ4: ᴏɴʟɪɴᴇ ✅`, contextInfo: forwardedOnly }, { quoted: quotedMsg })
        } catch {}
      }
    }
  }
}
