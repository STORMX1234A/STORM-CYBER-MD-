'use strict'
import 'dotenv/config';
function toSC(t){const m={a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ'};return String(t).toLowerCase().split('').map(c=>m[c]||c).join('')}
const sleep = (ms) => new Promise(r => setTimeout(r, ms))
export default {
  name: "demote2",
  description: "demote2",
  execute: async (sock, m, args) => {
    const chatId = m.key.remoteJid
    const footer = `> ᴘᴏᴡᴇʀᴇᴅ ʙʏ sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ`
    const sender = m.key.participant || m.key.remoteJid
    const ctx = m.message?.extendedTextMessage?.contextInfo || m.message?.imageMessage?.contextInfo || m.message?.videoMessage?.contextInfo || {}
    const botJid = sock.user?.id || ''
    const botNum = String(botJid).split(':')[0].split('@')[0]
    const senderNum = String(sender).split('@')[0]
    const isOwner = senderNum === botNum || String(sender).includes(botNum)
    let meta = null
    try { meta = await sock.groupMetadata(chatId) } catch(e) {}
    let isAdmin = false
    if(meta){
      const me = meta.participants.find(p => String(p.id) === sender || String(p.id).split('@')[0] === senderNum || String(p.lid || '') === sender || String(p.phoneNumber || '') === senderNum)
      isAdmin = me && (me.admin === 'admin' || me.admin === 'superadmin')
    }
    if(!isAdmin && !isOwner){
      return sock.sendMessage(chatId, { text: `❌ ${toSC('only admins and owner can use demote2')}\n\n${footer}` }, { quoted: m })
    }
    let target = null
    if(ctx.participant) target = ctx.participant
    if(!target && ctx.mentionedJid && ctx.mentionedJid.length) target = ctx.mentionedJid[0]
    if(!target && args[0]){
      const num = String(args[0]).replace(/[^0-9]/g, '')
      if(num) target = num + '@s.whatsapp.net'
    }
    if(!target){
      return sock.sendMessage(chatId, { text: `💬 ${toSC('reply to user with .demote2 to remove them from admin')}\n\n${footer}` }, { quoted: m })
    }
    let targetData = null
    if(meta){
      targetData = meta.participants.find(p => String(p.id) === target || String(p.id).split('@')[0] === String(target).split('@')[0] || String(p.lid || '') === target)
      if(targetData && targetData.admin === 'superadmin'){
        return sock.sendMessage(chatId, { text: `❌ ${toSC('cannot demote group creator')}\n\n${footer}` }, { quoted: m })
      }
      if(targetData && !(targetData.admin === 'admin' || targetData.admin === 'superadmin')){
        return sock.sendMessage(chatId, { text: `⚠️ ${toSC('that user is not admin')}\n\n${footer}` }, { quoted: m })
      }
      if(targetData) target = targetData.id
    }
    try {
      await sock.groupParticipantsUpdate(chatId, [target], 'demote')
    } catch(e) {
      console.log('DEMOTE2 ERROR:', e?.message || e)
      return sock.sendMessage(chatId, { text: `❌ ${toSC('whatsapp blocked demote')} : ${e?.message || 'unknown'}\n\n${footer}` }, { quoted: m })
    }
    await sleep(1500)
    let stillAdmin = true
    try {
      const fresh = await sock.groupMetadata(chatId)
      const check = fresh.participants.find(p => String(p.id) === target || String(p.id).split('@')[0] === String(target).split('@')[0])
      stillAdmin = check && (check.admin === 'admin' || check.admin === 'superadmin')
    } catch(e) {}
    if(stillAdmin){
      return sock.sendMessage(chatId, { text: `❌ ${toSC('demote failed, bot is not admin or target is creator')}\n\n${footer}` }, { quoted: m })
    }
    let aiText = `${toSC('demoted from admin')}`
    try {
      const key = process.env.GROQ_API_KEY
      if(key){
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'openai/gpt-oss-120b',
            messages: [{ role: 'user', content: 'Write one very short message for someone just demoted from WhatsApp group admin. Max 12 words. No emoji overload. No hashtags. Be calm and respectful.' }],
            temperature: 0.8,
            max_tokens: 60
          })
        })
        const j = await res.json()
        const t = j?.choices?.[0]?.message?.content
        if(t) aiText = String(t).trim()
      }
    } catch(e) {}
    const name = String(target).split('@')[0]
    await sock.sendMessage(chatId, { text: `📉 *${toSC('demote2')}*\n\n@${name} ${aiText}\n\n${footer}`, mentions: [target] }, { quoted: m })
  }
}
