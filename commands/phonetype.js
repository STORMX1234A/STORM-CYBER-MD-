import fs from 'fs';

function getPhone(id){
  if(!id) return { os:"ᴜɴᴋɴᴏᴡɴ", type:"ᴜɴᴋɴᴏᴡɴ", conf:"0%", note:"ɴᴏ ᴍsɢ ɪᴅ" }
  let i = String(id).toUpperCase()
  let pre = i.slice(0,4)
  if(i.startsWith("3EB0") && i.length===22) return { os:"ᴀɴᴅʀᴏɪᴅ", type:"ᴀɴᴅʀᴏɪᴅ ᴘʜᴏɴᴇ", conf:"90%", note:"3ᴇʙ0 + 22 = ᴀɴᴅʀᴏɪᴅ" }
  if(i.startsWith("3EB0") && i.length===20) return { os:"ɪᴏs", type:"ɪᴘʜᴏɴᴇ", conf:"90%", note:"3ᴇʙ0 + 20 = ɪᴏs" }
  if(i.startsWith("3EB")) return { os:"ᴀɴᴅʀᴏɪᴅ / ɪᴏs", type:"ᴍᴏʙɪʟᴇ ᴘʜᴏɴᴇ", conf:"70%", note:"3ᴇʙ = ᴍᴏʙɪʟᴇ, ᴄᴀɴ'ᴛ sᴘʟɪᴛ ᴀɴᴅʀᴏɪᴅ/ɪᴏs" }
  if(i.startsWith("3A")) return { os:"ᴡɪɴᴅᴏᴡs / ᴍᴀᴄ / ʟɪɴᴜx", type:"ᴡᴇʙ / ᴅᴇsᴋᴛᴏᴘ", conf:"85%", note:"3ᴀ = ᴡᴇʙ / ᴅᴇsᴋᴛᴏᴘ / ʟɪɴᴋᴇᴅ" }
  if(i.startsWith("3F")) return { os:"ᴡᴇʙ", type:"ᴡᴇʙ", conf:"80%", note:"3ғ = ᴡᴇʙ sᴇssɪᴏɴ" }
  if(i.startsWith("BAE5") || i.startsWith("B19")) return { os:"ʙᴏᴛ / sᴇʀᴠᴇʀ", type:"ʙᴏᴛ / ʙᴀɪʟᴇʏs", conf:"95%", note:"ʙᴀᴇ5/ʙ19 = ʙᴏᴛ" }
  return { os:"ᴜɴᴋɴᴏᴡɴ", type:"ᴜɴᴋɴᴏᴡɴ", conf:"30%", note:`ᴜɴᴋɴᴏᴡɴ ᴘʀᴇғɪx ${pre}` }
}

function cleanNum(s){ return String(s||"").replace(/[^0-9]/g,"") }

function getQuoted(m){
  try{
    if(m?.quoted) return m.quoted
    let ctx = m?.msg?.contextInfo || m?.message?.extendedTextMessage?.contextInfo || m?.contextInfo
    if(ctx?.quotedMessage) return { ...ctx, message: ctx.quotedMessage, sender: ctx.participant, key:{ id: ctx.stanzaId, participant: ctx.participant }, pushName: ctx.pushName }
    if(ctx?.participant) return { sender: ctx.participant, key:{ id: ctx.stanzaId, participant: ctx.participant } }
  }catch{}
  return null
}
function getMentioned(m){
  try{
    if(m?.mentionedJid?.length) return m.mentionedJid
    let ctx = m?.msg?.contextInfo || m?.message?.extendedTextMessage?.contextInfo || m?.contextInfo
    if(ctx?.mentionedJid?.length) return ctx.mentionedJid
    let text = m?.body || m?.text || m?.message?.conversation || m?.message?.extendedTextMessage?.text || ""
    let mm = text.match(/@(\d{7,15})/)
    if(mm) return [`${mm[1]}@s.whatsapp.net`]
  }catch{}
  return []
}

export default {
name:"phonetype",
aliases:["phone","phonecheck","getphone","devicetype"],
execute: async(sock, m, args)=>{
  try{
    let botId = sock.user?.id?.split(":")[0].split("@")[0] || ""
    let sender = (m.sender||"").split("@")[0]
    let chatId = m.chat || m.key?.remoteJid

    // perm: owner / sudo / group admin (same as device)
    let sudoList=[]
    try{ if(fs.existsSync("./database/sudo.json")) sudoList=JSON.parse(fs.readFileSync("./database/sudo.json")) }catch{}
    try{ if(fs.existsSync(`./database/sudo_${botId}.json`)){ let e=JSON.parse(fs.readFileSync(`./database/sudo_${botId}.json`)); sudoList=sudoList.concat(e) } }catch{}
    let isOwner = sender===botId
    let isSudo = sudoList.includes(sender)
    let isGroupAdmin=false, isGroup = chatId?.endsWith("@g.us")
    if(isGroup){
      try{ let meta=await sock.groupMetadata(chatId); let admins=meta.participants.filter(p=>p.admin!==null).map(a=>a.id.split("@")[0]); if(admins.includes(sender)) isGroupAdmin=true }catch{}
    }
    if(!isOwner && !isSudo && !isGroupAdmin){
      return await sock.sendMessage(chatId,{text:"ǫᴜᴀɴᴛᴜᴍ ᴄʟᴇᴀʀᴀɴᴄᴇ ʀᴇǫᴜɪʀᴇᴅ"},{quoted:m})
    }

    // --- target: reply > mention > number > self ---
    let targetId = m.sender, targetMsg = m, mode="sᴇʟғ"
    let quoted = getQuoted(m)
    if(quoted && (quoted.sender||quoted.participant||quoted.key?.participant)){
      targetId = quoted.sender || quoted.participant || quoted.key?.participant || m.sender
      targetMsg = quoted; mode="ʀᴇᴘʟʏ"
    } else {
      let men = getMentioned(m)
      if(men.length){ targetId=men[0]; mode="ᴛᴀɢ" }
      else if(args?.length && cleanNum(args[0]).length>=7){ targetId=`${cleanNum(args[0])}@s.whatsapp.net`; mode="ɴᴜᴍʙᴇʀ" }
    }
    if(!String(targetId).includes("@")) targetId=`${cleanNum(targetId)}@s.whatsapp.net`
    let num = targetId.split("@")[0].split(":")[0]

    // --- claimed model text: everything after number/mention ---
    // ex: phonetype 256... Samsung A14 6GB RAM 128GB
    // ex: phonetype @user iPhone 13 4GB
    let fullText = m?.body || m?.text || m?.message?.conversation || m?.message?.extendedTextMessage?.text || ""
    let claimed = fullText.replace(/^(?:\.|\/|!)?\s*phonetype|phone|phonecheck/i,"").trim()
    claimed = claimed.replace(/@\d{7,15}/,"").replace(/^\d{7,15}/,"").trim()
    let ram = "ɴᴏᴛ ᴇxᴘᴏsᴇᴅ ʙʏ ᴡʜᴀᴛsᴀᴘᴘ"
    let storage = "ɴᴏᴛ ᴇxᴘᴏsᴇᴅ ʙʏ ᴡʜᴀᴛsᴀᴘᴘ"
    if(claimed){
      let ramM = claimed.match(/(\d{1,2})\s*gb\s*ram/i)
      if(ramM) ram = `${ramM[1]}ɢʙ (ᴄʟᴀɪᴍᴇᴅ)`
      let stM = claimed.match(/(\d{2,4})\s*gb(?!\s*ram)/i) || claimed.match(/(\d)\s*tb/i)
      if(stM) storage = stM[0].toUpperCase() + " (ᴄʟᴀɪᴍᴇᴅ)"
    }

    // --- msg id only real for reply / self ---
    let msgId = "", msgTime=""
    if(mode==="ʀᴇᴘʟʏ"){ msgId = targetMsg.key?.id || targetMsg.id || targetMsg?.contextInfo?.stanzaId || ""; msgTime = targetMsg.messageTimestamp || "" }
    if(mode==="sᴇʟғ"){ msgId = m.key?.id || m.id || ""; msgTime = m.messageTimestamp || "" }

    let p = getPhone(msgId)
    let isBot = p.type.includes("ʙᴏᴛ")
    let isWeb = p.type.includes("ᴡᴇʙ") || p.type.includes("ᴅᴇsᴋᴛᴏᴘ")

    let name = targetMsg.pushName || m.pushName || "ɴ/ᴀ"
    let waExists="ᴜɴᴋɴᴏᴡɴ", pfp="ɴᴏ ᴘғᴘ", isTargetAdmin="ɴ/ᴀ"
    try{ let c=await sock.onWhatsApp(`${num}@s.whatsapp.net`); if(c?.[0]?.exists) waExists="✅ ʏᴇs"; else if(c?.[0]) waExists="❌ ɴᴏ" }catch{}
    try{ let u=await sock.profilePictureUrl(targetId,"image"); if(u) pfp="✅ ʏᴇs" }catch{}
    if(isGroup){
      try{ let meta=await sock.groupMetadata(chatId); let pp=meta.participants.find(x=>x.id.split("@")[0]===num||x.id===targetId); isTargetAdmin=pp?.admin?`✅ ${pp.admin}`:"❌ ɴᴏᴛ ᴀᴅᴍɪɴ" }catch{}
    }
    let timeStr = msgTime ? new Date(Number(msgTime)*1000).toLocaleString("en-GB") : "ɴ/ᴀ"

    let phoneLine = ""
    let warn = ""
    if(!msgId){
      phoneLine = `ᴘʜᴏɴᴇ ᴛʏᴘᴇ: ⚠️ ᴄᴀɴɴᴏᴛ ᴠᴇʀɪғʏ ғʀᴏᴍ ᴛᴀɢ / ɴᴜᴍʙᴇʀ ᴀʟᴏɴᴇ\nᴛɪᴘ: ʀᴇᴘʟʏ ᴛᴏ ᴛʜᴇɪʀ ᴍᴇssᴀɢᴇ + *phonetype*`
      warn = `⚠️ ᴡʜᴀᴛsᴀᴘᴘ ᴅᴏᴇs ɴᴏᴛ ɢɪᴠᴇ ᴍᴏᴅᴇʟ / ʀᴀᴍ ғʀᴏᴍ ɴᴜᴍʙᴇʀ`
    } else {
      phoneLine = `ᴘʜᴏɴᴇ ᴛʏᴘᴇ: ${p.type}\nᴏs: ${p.os}\nᴄᴏɴғɪᴅᴇɴᴄᴇ: ${p.conf}\nᴘʀᴇғɪx: ${String(msgId).slice(0,4).toUpperCase()}\nᴍsɢ ɪᴅ ʟᴇɴ: ${String(msgId).length}\nɴᴏᴛᴇ: ${p.note}`
      warn = isBot ? `⚠️ ʙᴏᴛ ᴅᴇᴛᴇᴄᴛᴇᴅ` : isWeb ? `⚠️ ᴏɴ ᴡᴇʙ / ᴅᴇsᴋᴛᴏᴘ - ɴᴏᴛ ᴏɴ ᴘʜᴏɴᴇ` : `✅ ᴏɴ ᴘʜᴏɴᴇ`
    }

    let result = `ᴘʜᴏɴᴇᴛʏᴘᴇ ᴄʜᴇᴄᴋ

ᴍᴏᴅᴇ: ${mode}
ᴜsᴇʀ: @${num}
ɴᴀᴍᴇ: ${name}
ᴊɪᴅ: ${targetId}
ɴᴜᴍʙᴇʀ: +${num}
ᴡʜᴀᴛsᴀᴘᴘ ᴇxɪsᴛs: ${waExists}
ᴘғᴘ: ${pfp}
ɢʀᴏᴜᴘ ᴀᴅᴍɪɴ: ${isTargetAdmin}
ᴍsɢ ᴛɪᴍᴇ: ${timeStr}

${phoneLine}

ᴄʟᴀɪᴍᴇᴅ ᴍᴏᴅᴇʟ: ${claimed || "ɴᴏᴛ ɢɪᴠᴇɴ - ᴀᴅᴅ ɪᴛ ʟɪᴋᴇ: phonetype @user Samsung A14 6GB"}
ʀᴀᴍ: ${ram}
sᴛᴏʀᴀɢᴇ: ${storage}
ᴄʜɪᴘsᴇᴛ / ᴄᴀᴍᴇʀᴀ / ʙᴀᴛᴛᴇʀʏ: ɴᴏᴛ ᴇxᴘᴏsᴇᴅ ʙʏ ᴡʜᴀᴛsᴀᴘᴘ

${warn}
${msgId ? `ᴍsɢ ɪᴅ: ${msgId}` : ``}

> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ x`

    await sock.sendMessage(chatId,{text:result, mentions:[targetId]},{quoted:m})

  }catch(e){
    console.log(e)
    await sock.sendMessage(m.chat,{text:"ᴘʜᴏɴᴇᴛʏᴘᴇ ᴄʜᴇᴄᴋ ғᴀɪʟᴇᴅ"},{quoted:m})
  }
}
}
