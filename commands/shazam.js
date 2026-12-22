function toSmallCaps(t){
 const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'}
 return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')
}

import { downloadContentFromMessage } from '@whiskeysockets/baileys'

export default {
name:"shazam",
alias:["sʜᴀᴢᴀᴍ","whatsong","findsong"],
execute: async(sock, m, args)=>{
 try{
  if(!m.isOwner && !m.isCreator && !m.key.fromMe){
    return sock.sendMessage(m.chat,{text:`${toSmallCaps("only subbot owner")}`},{quoted:m})
  }

  let q = m.quoted ? m.quoted : m
  let msg = q.message || q.msg || m.message
  let mime = q.mimetype || q.msg?.mimetype || msg?.audioMessage?.mimetype || msg?.videoMessage?.mimetype || ""

  // get the actual media message object
  let mediaMsg = q.message || q.msg
  if (m.quoted) {
    mediaMsg = m.quoted.message || m.quoted.msg
  } else {
    mediaMsg = m.message
  }

  let type = null
  if (mediaMsg?.audioMessage) type = 'audio'
  else if (mediaMsg?.videoMessage) type = 'video'
  else if (mediaMsg?.documentMessage) type = 'document'
  else if (mime.includes('audio')) type = 'audio'
  else if (mime.includes('video')) type = 'video'

  if(!type){
    return sock.sendMessage(m.chat,{text:`${toSmallCaps("reply to an audio / video / voice note to shazam")}`},{quoted:m})
  }

  await sock.sendMessage(m.chat,{text:`${toSmallCaps("shazaming... listening")}`},{quoted:m})

  // proper download
  let stream = await downloadContentFromMessage(mediaMsg.audioMessage || mediaMsg.videoMessage || mediaMsg, type)
  let chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  let buffer = Buffer.concat(chunks)

  if(!buffer || buffer.length < 1000){
    return sock.sendMessage(m.chat,{text:`${toSmallCaps("failed to download audio, try shorter clip")}`},{quoted:m})
  }

  // API 1 - akuari shazam (working method with base64)
  let found = null
  try {
    let form = new FormData()
    form.append("file", new Blob([buffer], { type: 'audio/mpeg' }), "shazam.mp3")
    let res = await fetch("https://api.akuari.my.id/tools/shazam",{ method:"POST", body: form })
    let json = await res.json()
    console.log('[SHAZAM API1]', JSON.stringify(json).slice(0,500))
    if(json?.result || json?.data) found = json.result || json.data
  } catch(e){ console.log('API1 fail', e.message) }

  // API 2 - fallback audd free
  if(!found){
    try{
      let b64 = buffer.toString('base64')
      let res2 = await fetch(`https://api.akuari.my.id/tools/whatmusic`,{
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ audio: b64 })
      })
      let j2 = await res2.json()
      if(j2?.result) found = j2.result
    }catch(e){ console.log('API2 fail', e.message) }
  }

  // API 3 - fallback using shazam via shazam api
  if(!found){
    try{
      let form2 = new FormData()
      form2.append("file", new Blob([buffer]), "audio.ogg")
      let res3 = await fetch("https://shazam-api-free.p.rapidapi.com/shazam",{method:"POST",body:form2}).catch(()=>null)
    }catch{}
  }

  if(!found){
    return sock.sendMessage(m.chat,{text:`${toSmallCaps("no match found, try clearer / longer audio 10-20 sec")}`},{quoted:m})
  }

  let title = found?.title || found?.track?.title || found?.name || "Unknown"
  let artist = found?.artist || found?.subtitle || found?.track?.subtitle || found?.artists?.[0]?.name || ""
  let album = found?.album || found?.track?.sections?.[0]?.metadata?.find(x=>x.title==='Album')?.text || ""
  let cover = found?.images?.coverart || found?.track?.images?.coverart || found?.cover || ""
  let url = found?.url || found?.track?.url || ""
  let preview = found?.preview || found?.hub?.actions?.[1]?.uri || found?.track?.hub?.actions?.[1]?.uri || ""

  let txt = `◈ ${toSmallCaps("shazam found")}\n\n${toSmallCaps("title:")} ${title}\n${toSmallCaps("artist:")} ${artist}\n${album ? `${toSmallCaps("album:")} ${album}\n` : ""}${url ? `${toSmallCaps("link:")} ${url}\n` : ""}\n> sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ`

  if(cover){
    await sock.sendMessage(m.chat,{ image:{url:cover}, caption: txt },{quoted:m})
  } else {
    await sock.sendMessage(m.chat,{text:txt},{quoted:m})
  }

  if(preview){
    try{
      await sock.sendMessage(m.chat,{ audio:{url: preview}, mimetype:'audio/mpeg', fileName:`${title}.mp3` },{quoted:m})
    }catch{}
  }

 }catch(e){
  console.log('[SHAZAM ERR]', e)
  await sock.sendMessage(m.chat,{text:`${toSmallCaps("failed to shazam make sure audio is clear")}`},{quoted:m})
 }
}
}
