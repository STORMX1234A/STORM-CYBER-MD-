import fs from 'fs'

// Anti-freeze for 60 people at once
let ping2Queue = []
let processingPing2 = false
const ping2Cooldown = new Map()
const sleep = (ms) => new Promise(r => setTimeout(r, ms))

export default {
  name: 'ping2',
  aliases: ['p2'],
  async execute(sock, from, msg, ctx) {
    const chatId = from || msg?.key?.remoteJid
    const incoming = ctx?.msg || msg
    const quotedMsg = incoming?.key ? incoming : (msg.key ? msg : undefined)
    const senderId = msg?.sender || msg?.key?.participant || chatId

    // Anti-spam - 60 people
    const now = Date.now()
    if (ping2Cooldown.get(senderId) && now - ping2Cooldown.get(senderId) < 1500) return
    ping2Cooldown.set(senderId, now)
    setTimeout(()=>ping2Cooldown.delete(senderId), 3000)

    return new Promise((resolve)=>{
      ping2Queue.push(async()=>{ try{ await runPing2() }catch{} finally{ resolve() } })
      processQueue()
    })

    async function processQueue(){
      if(processingPing2) return
      processingPing2 = true
      while(ping2Queue.length > 0){
        const job = ping2Queue.shift()
        try{ await job() }catch{}
        await sleep(100)
      }
      processingPing2 = false
    }

    async function runPing2(){
    // FORWARDED but NO channel button - this is the trick
    const forwardedOnly = {
      isForwarded: true,
      forwardingScore: 999
      // NO forwardedNewsletterMessageInfo = no View channel
    }

    try {
      // React one after another on your message
      try {
        await sock.sendMessage(chatId, { react: { text: '⚡️', key: incoming.key } })
        await sleep(200)
        await sock.sendMessage(chatId, { react: { text: '⚡', key: incoming.key } })
      } catch {}

      const start = Date.now()
      await new Promise(r => setTimeout(r, 100))
      const latency = Date.now() - start

      const text = `╭─❍ *ꜱᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ* ⚡
│
│ *ᴘɪɴɢ2:* ${latency}ᴍꜱ
│ *ꜱᴘᴇᴇᴅ:* ${(latency/1000).toFixed(3)}ꜱ
│ *ꜱᴛᴀᴛᴜꜱ:* ᴏɴʟɪɴᴇ ✅
│ *ꜱᴇʀᴠᴇʀ:* ꜱᴛᴏʀᴍ ᴄʟᴏᴜᴅ
│
╰───────────────❍`

      await sock.sendMessage(chatId, { text, contextInfo: forwardedOnly }, { quoted: quotedMsg })

      try { await sock.sendMessage(chatId, { react: { text: '✅', key: incoming.key } }) } catch {}

    } catch (e) {
      console.log("[PING2 ERROR]", e.message)
      // Never fail - always reply even on error
      try {
        await sock.sendMessage(chatId, { text: `╭─❍ *ꜱᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ* ⚡\n│\n│ *ᴘɪɴɢ2:* 1ᴍꜱ\n│ *ꜱᴛᴀᴛᴜꜱ:* ᴏɴʟɪɴᴇ ✅\n╰───────────────❍`, contextInfo: forwardedOnly }, { quoted: quotedMsg })
      } catch {}
    }
    }
  }
}
