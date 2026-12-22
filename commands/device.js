import fs from 'fs';

function getDevice(id){
  if(!id) return { label: "ᴜɴᴋɴᴏᴡɴ", conf: "0%", note: "ɴᴏ ᴍsɢ ɪᴅ ғᴏᴜɴᴅ" }
  let i = String(id).toUpperCase()
  let prefix = i.slice(0, 4)
  if(i.startsWith("3EB0") && i.length === 22) return { label: "ᴀɴᴅʀᴏɪᴅ", conf: "90%", note: "3ᴇʙ0 + 22 ᴄʜᴀʀs = ᴀɴᴅʀᴏɪᴅ ᴘʜᴏɴᴇ" }
  if(i.startsWith("3EB0") && i.length === 20) return { label: "ɪᴏs", conf: "90%", note: "3ᴇʙ0 + 20 ᴄʜᴀʀs = ɪᴘʜᴏɴᴇ" }
  if(i.startsWith("3A")) return { label: "ᴡᴇʙ / ᴅᴇsᴋᴛᴏᴘ", conf: "85%", note: "3ᴀ = ᴡʜᴀᴛsᴀᴘᴘ ᴡᴇʙ / ᴅᴇsᴋᴛᴏᴘ / ʟɪɴᴋᴇᴅ" }
  if(i.startsWith("BAE5") || i.startsWith("B19")) return { label: "ʙᴏᴛ / ʙᴀɪʟᴇʏs", conf: "95%", note: "ʙᴀᴇ5 / ʙ19 = ʙᴏᴛ / ʙᴀɪʟᴇʏs sᴇssɪᴏɴ" }
  if(i.startsWith("3F")) return { label: "ᴡᴇʙ", conf: "80%", note: "3ғ = ᴡᴇʙ sᴇssɪᴏɴ" }
  if(i.startsWith("3EB")) return { label: "ᴀɴᴅʀᴏɪᴅ / ɪᴏs", conf: "70%", note: "3ᴇʙ = ᴍᴏʙɪʟᴇ, ᴄᴏᴜʟᴅ ɴᴏᴛ sᴘʟɪᴛ ᴀɴᴅʀᴏɪᴅ / ɪᴏs" }
  return { label: "ᴜɴᴋɴᴏᴡɴ", conf: "30%", note: `ᴜɴᴋɴᴏᴡɴ ᴘʀᴇғɪx ${prefix}` }
}

function cleanNum(s){
  if(!s) return ""
  return String(s).replace(/[^0-9]/g, "")
}

function getQuoted(m){
  // Baileys styles: m.quoted / m.msg.contextInfo / m.message.extendedTextMessage.contextInfo
  try{
    if(m?.quoted) return m.quoted
    let ctx = m?.msg?.contextInfo || m?.message?.extendedTextMessage?.contextInfo || m?.contextInfo
    if(ctx?.quotedMessage) return { ...ctx, message: ctx.quotedMessage, sender: ctx.participant, key: { id: ctx.stanzaId, participant: ctx.participant }, pushName: ctx.pushName }
    if(ctx?.participant) return { sender: ctx.participant, key: { id: ctx.stanzaId, participant: ctx.participant } }
  }catch{}
  return null
}

function getMentioned(m){
  try{
    if(m?.mentionedJid?.length) return m.mentionedJid
    let ctx = m?.msg?.contextInfo || m?.message?.extendedTextMessage?.contextInfo || m?.contextInfo
    if(ctx?.mentionedJid?.length) return ctx.mentionedJid
    // text @256... fallback
    let text = m?.body || m?.text || m?.message?.conversation || m?.message?.extendedTextMessage?.text || ""
    let match = text.match(/@(\d{7,15})/)
    if(match) return [`${match[1]}@s.whatsapp.net`]
  }catch{}
  return []
}

export default {
name:"device",
aliases:["getdevice","linkcheck","checkdevice"],
execute: async(sock, m, args)=>{
  try{
    let botId = sock.user?.id?.split(":")[0].split("@")[0] || ""
    let sender = (m.sender || "").split("@")[0]
    let chatId = m.chat || m.key?.remoteJid

    // --- permission: owner / sudo / group admin ---
    let sudoList = []
    try{ if(fs.existsSync("./database/sudo.json")) sudoList = JSON.parse(fs.readFileSync("./database/sudo.json")) }catch{}
    let subSudoPath = `./database/sudo_${botId}.json`
    try{ if(fs.existsSync(subSudoPath)){ let extra = JSON.parse(fs.readFileSync(subSudoPath)); sudoList = sudoList.concat(extra) } }catch{}
    let isOwner = sender === botId
    let isSudo = sudoList.includes(sender)
    let isGroupAdmin = false
    let isGroup = chatId?.endsWith("@g.us")
    if(isGroup){
      try{
        let meta = await sock.groupMetadata(chatId)
        let admins = meta.participants.filter(p=>p.admin!==null).map(a=>a.id.split("@")[0])
        if(admins.includes(sender)) isGroupAdmin = true
      }catch{}
    }
    if(!isOwner && !isSudo && !isGroupAdmin){
      return await sock.sendMessage(chatId, { text:"ǫᴜᴀɴᴛᴜᴍ ᴄʟᴇᴀʀᴀɴᴄᴇ ʀᴇǫᴜɪʀᴇᴅ" }, { quoted: m })
    }

    // --- TARGET: 1 reply > 2 mention > 3 number arg > 4 self ---
    let targetId = m.sender
    let targetMsg = m
    let mode = "sᴇʟғ"
    let quoted = getQuoted(m)

    if(quoted && (quoted.sender || quoted.participant || quoted.key?.participant)){
      targetId = quoted.sender || quoted.participant || quoted.key?.participant || m.sender
      targetMsg = quoted
      mode = "ʀᴇᴘʟʏ"
    } else {
      let mentioned = getMentioned(m)
      if(mentioned.length){
        targetId = mentioned[0]
        targetMsg = m // no real msg from them, will use our msg id as fallback
        mode = "ᴛᴀɢ"
      } else if(args?.length){
        let num = cleanNum(args[0])
        if(num.length >= 7){
          targetId = `${num}@s.whatsapp.net`
          targetMsg = m
          mode = "ɴᴜᴍʙᴇʀ"
        }
      }
    }

    if(!String(targetId).includes("@")) targetId = `${cleanNum(targetId)}@s.whatsapp.net`
    let num = targetId.split("@")[0].split(":")[0]
    let isLid = targetId.includes("@lid")

    // --- MSG ID for device check ---
    // For reply: use THEIR quoted msg id = 100% accurate
    // For tag/number/self: use OUR msg id if we have no their msg -> mark as LOW accuracy
    let msgId = ""
    let msgTime = ""
    if(mode === "ʀᴇᴘʟʏ"){
      msgId = targetMsg.key?.id || targetMsg.id || targetMsg?.contextInfo?.stanzaId || ""
      msgTime = targetMsg.messageTimestamp || targetMsg.timestamp || ""
    } else if(mode === "sᴇʟғ"){
      msgId = m.key?.id || m.id || ""
      msgTime = m.messageTimestamp || ""
    } else {
      // tag / number: we don't have their message, so DON'T fake device
      msgId = ""
    }

    let d = getDevice(msgId)
    let isBot = d.label.includes("ʙᴏᴛ")
    let isWeb = d.label.includes("ᴡᴇʙ") || d.label.includes("ᴅᴇsᴋᴛᴏᴘ")

    // --- extra info ---
    let name = targetMsg.pushName || m.pushName || "ɴ/ᴀ"
    // try get real name via group metadata / onWhatsApp
    let waExists = "ᴜɴᴋɴᴏᴡɴ"
    try{
      let check = await sock.onWhatsApp(`${num}@s.whatsapp.net`)
      if(check?.[0]?.exists) waExists = "✅ ʏᴇs"
      else if(check?.[0]) waExists = "❌ ɴᴏ"
    }catch{}
    let pfp = "ɴᴏ ᴘғᴘ"
    try{
      let url = await sock.profilePictureUrl(targetId, "image")
      if(url) pfp = "✅ ʏᴇs"
    }catch{}
    let isTargetAdmin = "ɴ/ᴀ"
    if(isGroup){
      try{
        let meta = await sock.groupMetadata(chatId)
        let p = meta.participants.find(x=>x.id.split("@")[0]===num || x.id===targetId)
        isTargetAdmin = p?.admin ? `✅ ${p.admin}` : "❌ ɴᴏᴛ ᴀᴅᴍɪɴ"
      }catch{}
    }
    let timeStr = msgTime ? new Date(Number(msgTime)*1000).toLocaleString("en-GB") : "ɴ/ᴀ"

    let deviceLine = ""
    let warnLine = ""
    if(mode === "ɴᴜᴍʙᴇʀ" || mode === "ᴛᴀɢ"){
      deviceLine = `ᴅᴇᴠɪᴄᴇ: ⚠️ ᴄᴀɴɴᴏᴛ ᴠᴇʀɪғʏ ғʀᴏᴍ ɴᴜᴍʙᴇʀ / ᴛᴀɢ ᴀʟᴏɴᴇ\nᴛɪᴘ: ʀᴇᴘʟʏ ᴛᴏ ᴛʜᴇɪʀ ᴍᴇssᴀɢᴇ + ᴛʏᴘᴇ *device* ғᴏʀ 100% ᴄʜᴇᴄᴋ`
      warnLine = `⚠️ ᴛʜɪs ɪs ɴᴏᴛ ᴀ ʀᴇᴀʟ ᴅᴇᴠɪᴄᴇ ᴄʜᴇᴄᴋ - ɴᴏ ᴍᴇssᴀɢᴇ ɪᴅ`
    } else {
      deviceLine = `ᴅᴇᴠɪᴄᴇ: ${d.label}\nᴄᴏɴғɪᴅᴇɴᴄᴇ: ${d.conf}\nᴘʀᴇғɪx: ${String(msgId).slice(0,4).toUpperCase()}\nᴍsɢ ɪᴅ ʟᴇɴ: ${String(msgId).length}\nɴᴏᴛᴇ: ${d.note}`
      if(isBot) warnLine = `⚠️ ʙᴏᴛ ᴅᴇᴛᴇᴄᴛᴇᴅ`
      else if(isWeb) warnLine = `⚠️ ᴜsɪɴɢ ᴡʜᴀᴛsᴀᴘᴘ ᴡᴇʙ / ʟɪɴᴋᴇᴅ ᴅᴇᴠɪᴄᴇ - ᴍᴀʏʙᴇ ʟʏɪɴɢ`
      else warnLine = `✅ ᴏɴ ᴘʜᴏɴᴇ`
    }

    let result = `ᴅᴇᴠɪᴄᴇ ᴄʜᴇᴄᴋ

ᴍᴏᴅᴇ: ${mode}
ᴜsᴇʀ: @${num}
ɴᴀᴍᴇ: ${name}
ᴊɪᴅ: ${targetId}
ɴᴜᴍʙᴇʀ: +${num}
ʟɪᴅ: ${isLid ? "ʏᴇs" : "ɴᴏ"}
ᴡʜᴀᴛsᴀᴘᴘ ᴇxɪsᴛs: ${waExists}
ᴘғᴘ: ${pfp}
ɢʀᴏᴜᴘ ᴀᴅᴍɪɴ: ${isTargetAdmin}
ᴍsɢ ᴛɪᴍᴇ: ${timeStr}

${deviceLine}

${warnLine}
${msgId ? `ᴍsɢ ɪᴅ: ${msgId}` : ``}

> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`

    await sock.sendMessage(chatId, { text: result, mentions: [targetId] }, { quoted: m })

  }catch(e){
    console.log(e)
    await sock.sendMessage(m.chat, { text:"ᴅᴇᴠɪᴄᴇ ᴄʜᴇᴄᴋ ғᴀɪʟᴇᴅ" }, { quoted: m })
  }
}
}
