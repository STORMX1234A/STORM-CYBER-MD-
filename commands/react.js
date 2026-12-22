function toSC(s) {
  const mp = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' }
  return String(s).toLowerCase().split('').map(c => mp[c] || c).join('')
}
function parseCount(str) {
  if (!str) return 1
  str = String(str).toLowerCase().trim()
  if (str.endsWith('k')) return Math.floor(parseFloat(str) * 1000) || 1000
  if (str.endsWith('m')) return Math.floor(parseFloat(str) * 1000000) || 1000000
  return parseInt(str) || 1
}

export default {
  name: 'react',
  aliases: ['creact','channelreact'],
  execute: async (sock, m, args) => {
    const doReact = async (emoji) => {
      try { await sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }) } catch {}
    }
    try {
      if (!m.isOwner && !m.isSubBotOwner) {
        await doReact("❌")
        return await sock.sendMessage(m.chat, { text: `🔐 ${toSC("owner only")}\n> ${toSC("powered by storm")} 𝐗` }, { quoted: m })
      }

      // .react <channel link> <emojis> <count> OR .react <link> <count> replying to channel post
      let link = args[0] || ""
      let emojiArg = args[1] || "❤️"
      let countArg = args[2] || "1"

      if (args.length === 2 && /^\d+[km]?$/i.test(args[1])) { countArg = args[1]; emojiArg = "❤️" }

      let count = parseCount(countArg)
      if (count > 10000) count = 10000
      if (count < 1) count = 1

      let emojis = [...String(emojiArg).matchAll(/\p{Extended_Pictographic}|\p{Emoji_Component}|\p{Emoji}/gu)].map(x=>x[0])
      if (emojis.length===0) emojis=[emojiArg]

      let channelJid = ""
      if (link.includes('whatsapp.com/channel/')) {
        channelJid = link.split('/channel/')[1].split('/')[0].split('?')[0].split(' ')[0] + "@newsletter"
      } else if (link.includes('@newsletter')) channelJid = link
      else if (link) channelJid = link.replace(/[^0-9]/g,'') + "@newsletter"

      // also check if user replied to a channel post forwarded
      let ctx = m.message?.extendedTextMessage?.contextInfo
      let quotedRemote = ctx?.remoteJid
      if ((!channelJid || channelJid==="@newsletter") && quotedRemote?.endsWith('@newsletter')) channelJid = quotedRemote

      if (!channelJid || channelJid==="@newsletter") {
        await doReact("❓")
        return await sock.sendMessage(m.chat, { text: `${toSC("usage")}: .react <channel link> 🌐😅😍 5k\n${toSC("example")}: .react https://whatsapp.com/channel/0029Va... ❤️🔥 41\n\n> ${toSC("powered by storm")} 𝐗` }, { quoted: m })
      }

      await doReact("🔥")
      await sock.sendMessage(m.chat, { text: `${toSC("fetching channel message")}...` }, { quoted: m })

      // get real message id from channel
      let targetId = null
      // if reply has stanzaId and same channel, use it
      if (ctx?.stanzaId && quotedRemote===channelJid) targetId = ctx.stanzaId

      if (!targetId) {
        try {
          // try baileys newsletter fetch
          if (typeof sock.newsletterFetchMessages === 'function') {
            const data = await sock.newsletterFetchMessages(channelJid, 1, 0)
            let msgs = data?.messages || data || []
            if (Array.isArray(msgs) && msgs[0]?.key?.id) targetId = msgs[0].key.id
            else if (data?.messages?.[0]?.key?.id) targetId = data.messages[0].key.id
          }
        } catch(e){ console.log('[FETCH MSG]', e.message) }
      }

      if (!targetId) {
        // last fallback: try via newsletter metadata
        try {
          const meta = await sock.newsletterMetadata?.('jid', channelJid)
          // metadata doesn't give msg id, so we need to ask user to reply
        } catch{}
        await doReact("❌")
        return await sock.sendMessage(m.chat, { text: `${toSC("could not get channel post id")}\n${toSC("open the channel post, copy link and retry")}\n${toSC("or reply to the channel post in your dm and use")} .react ${link} ${emojis.join('')} ${countArg}\n\n> ${toSC("powered by storm")} 𝐗` }, { quoted: m })
      }

      let sent=0, failed=0
      for (let i=0;i<count;i++) {
        let emoji = emojis[i % emojis.length]
        try {
          let done=false
          // method 1 - official newsletter react
          if (typeof sock.newsletterReactMessage === 'function') {
            try { await sock.newsletterReactMessage(channelJid, targetId, emoji); done=true } catch(e){ console.log('newsletterReact fail', e.message) }
          }
          // method 2 - raw reaction
          if (!done) {
            await sock.sendMessage(channelJid, { react: { text: emoji, key: { remoteJid: channelJid, id: targetId, fromMe: false, participant: undefined } } })
          }
          sent++
          await new Promise(r=>setTimeout(r, 500))
        } catch(e){ failed++; console.log('[REACT LOOP]', e.message); await new Promise(r=>setTimeout(r, 700)) }
        if (i===0 || i===10 || i===count-1) {
          // keep alive update
        }
      }

      await doReact("✅")
      return await sock.sendMessage(m.chat, {
        text: `${toSC("your reactions was posted over")} 1 ${toSC("channel")}\n\n${toSC("channel")}: ${channelJid}\n${toSC("post id")}: ${targetId}\n${toSC("sent")}: ${sent} / ${count}\n${toSC("failed")}: ${failed}\n${toSC("emojis")}: ${emojis.join(' ')}\n\n> ${toSC("powered by storm")} 𝐗`
      }, { quoted: m })

    } catch(e){
      console.log('[REACT]', e)
      await doReact("❌")
      await sock.sendMessage(m.chat, { text: `${toSC("error")}: ${e.message}` }, { quoted: m })
    }
  }
}
