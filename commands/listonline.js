//rm./src/commands/online.js./src/commands/online2.js

//cat >./src/commands/online.js << 'EOF'
export default {
  name: "listonline",
  alias: ["lonline"],
  desc: "List online pipo",
  category: "group",
  async execute(sock, from, msg) {
    if (!from.endsWith('@g.us')) {
      return sock.sendMessage(from, { text: "❌ ɢʀᴏᴜᴘ ᴏɴʟʏ ᴄᴏᴍᴀɴᴅ" }, { quoted: msg })
    }

    // React 👀
    await sock.sendMessage(from, { react: { text: "👀", key: msg.key } })

    const metadata = await sock.groupMetadata(from)
    let onlineUsers = []

    const presenceHandler = (pres) => {
      if (pres.id && pres.presences) {
        for (let id in pres.presences) {
          let state = pres.presences[id].lastKnownPresence
          if (state === 'available' || state === 'composing' || state === 'recording') {
            if (!onlineUsers.includes(id)) onlineUsers.push(id)
          }
        }
      }
    }

    sock.ev.on('presence.update', presenceHandler)

    for (let p of metadata.participants) {
      await sock.presenceSubscribe(p.id)
      await new Promise(r => setTimeout(r, 80))
    }

    await sock.sendMessage(from, { text: "╭───『 *𝕊𝕋𝕆ℝ𝕄 𝕊ℂ𝔸ℕ𝔼ℝ* 』───\n│\n│ ⏳ 𝓒𝓱𝓮𝓬𝓴𝓲𝓷𝓰 𝓸𝓷𝓵𝓲𝓷𝓮 𝓹𝓲𝓹𝓸...\n│ ⌛ 6 𝓼𝓮𝓬𝓼\n│\n╰────────────────" }, { quoted: msg })

    await new Promise(r => setTimeout(r, 6000))

    sock.ev.off('presence.update', presenceHandler)

    // Fancy handwriting fonts
    const toFancy = (n) => {
      const map = {
        'a':'ᴀ','b':'ʙ','c':'ᴄ','d':'ᴅ','e':'ᴇ','f':'ғ','g':'ɢ','h':'ʜ','i':'ɪ','j':'ᴊ','k':'ᴋ','l':'ʟ','m':'ᴍ','n':'ɴ','o':'ᴏ','p':'ᴘ','q':'ǫ','r':'ʀ','s':'s','t':'ᴛ','u':'ᴜ','v':'ᴠ','w':'ᴡ','x':'x','y':'ʏ','z':'ᴢ'
      }
      return n.toLowerCase().split('').map(c=>map[c]||c).join('')
    }

    let text = ""
    text += "╭━━━〔 *ꜱᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ* 〕━━━┈⊷\n"
    text += "┃\n"
    text += `┃ *ɢʀᴏᴜᴘ:* ${metadata.subject}\n`
    text += `┃ *ᴛᴏᴛᴀʟ:* ${metadata.participants.length} ᴍᴇᴍʙᴇʀꜱ\n`
    text += "┃\n"

    if (onlineUsers.length > 0) {
      text += `┃ *🟢 ᴏɴʟɪɴᴇ ɴᴏᴡ:* ${onlineUsers.length}\n`
      text += "┃\n"
      onlineUsers.forEach((id, i) => {
        let num = id.split('@')[0]
        text += `┃ ${i+1}. @${num} • ${toFancy('online')}\n`
      })
      text += "┃\n"
      text += "╰━━━━━━━━━━━━━━━━━━┈⊷\n"
      text += `*ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ*`

      await sock.sendMessage(from, { react: { text: "🟢", key: msg.key } })
      await sock.sendMessage(from, { text, mentions: onlineUsers }, { quoted: msg })

    } else {
      text += "┃ *😴 ɴᴏ ᴏɴᴇ ɪꜱ ᴏɴʟɪɴᴇ*\n"
      text += "┃\n"
      text += "┃ *ʀᴇᴀꜱᴏɴ:* ᴛʜᴇʏ ʜɪᴅᴇ ᴏɴʟɪɴᴇ ꜱᴛᴀᴛᴜꜱ\n"
      text += "┃ ᴏʀ ᴀʟʟ ᴀʀᴇ ᴏꜰʟɪɴᴇ\n"
      text += "╰━━━━━━━━━━━━━━━━━━┈⊷"
      await sock.sendMessage(from, { react: { text: "😴", key: msg.key } })
      await sock.sendMessage(from, { text }, { quoted: msg })
    }
  }
}
//EOF
