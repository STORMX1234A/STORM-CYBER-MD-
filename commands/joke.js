'use strict'

function toSmallCaps(t) {
  const m = { a:'ᴀ',b:'ʙ',c:'ᴄ',d:'ᴅ',e:'ᴇ',f:'ғ',g:'ɢ',h:'ʜ',i:'ɪ',j:'ᴊ',k:'ᴋ',l:'ʟ',m:'ᴍ',n:'ɴ',o:'ᴏ',p:'ᴘ',q:'ǫ',r:'ʀ',s:'s',t:'ᴛ',u:'ᴜ',v:'ᴠ',w:'ᴡ',x:'x',y:'ʏ',z:'ᴢ' }
  const scSet = new Set(Object.values(m))
  return String(t || '').split('').map(c => {
    if (scSet.has(c)) return c
    if (/[a-zA-Z]/.test(c)) return m[c.toLowerCase()] || c
    return c
  }).join('')
}

function clean(s) {
  return String(s || '')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .replace(/ /g, '_')
    .slice(0, 80) || 'joke'
}

// 50 meme templates - all with people in them
const TEMPLATES = [
  'drake','distracted','woman-yelling-at-cat','two-buttons','doge',
  'buzz','disastergirl','success','spiderman','batman-slapping-robin',
  'epic-handshake','gru-plan','left-exit-12','bernie-i-am-once-again-asking',
  'change-my-mind','drake-2','anakin-padme','one-does-not-simply',
  'this-is-fine','crying-cat','anakin','pikachu','surprised-pikachu',
  'karen','keanu','trump-bill-signing','oprah','matrix-morpheus',
  'expanding-brain','sleeping-shaq','panik-kalm','tuxedo-winnie',
  'waiting-skeleton','guy-holding-cardboard','hide-the-pain-harold',
  'first-world-problems','bad-luck-brian','scumbag-steve','philosoraptor',
  'condescending-wonka','yao-ming','grumpy-cat','roll-safe',
  'awkward-moment-seal','y-u-no','grumpy-cat-table','brace-yourselves',
  'yoda','arthur-fist','clown-applying-makeup','npc-wojak'
]

export default {
  name: "joke",
  alias: ["ᴊᴏᴋᴇ", "jokes"],
  category: "fun",

  execute: async (sock, m, args) => {
    const chatId = m.chat || m.key?.remoteJid
    const quoted = m.key ? m : undefined

    const reply = (text) =>
      sock.sendMessage(chatId, { text: toSmallCaps(text) }, { quoted }).catch(() => {})

    try {
      await sock.sendMessage(chatId, { text: `${toSmallCaps("fetching joke...")} 😂` }, { quoted }).catch(() => {})

      let setup = ""
      let punchline = ""

      // 1. main joke api - free, no key
      try {
        const res = await fetch(`https://official-joke-api.appspot.com/random_joke`)
        const json = await res.json()
        if (json && json.setup && json.punchline) {
          setup = json.setup
          punchline = json.punchline
        }
      } catch {}

      // 2. fallback joke api
      if (!setup) {
        try {
          const res2 = await fetch(`https://api.akuari.my.id/other/joke`)
          const json2 = await res2.json()
          const full = json2.result || ""
          if (full) {
            const parts = full.split("\n")
            setup = parts[0] || full
            punchline = parts.slice(1).join(" ") || "😂"
          }
        } catch {}
      }

      // 3. last fallback - never crash, never empty
      if (!setup) {
        const fallbacks = [
          ["Why did the bot cross the road?", "To hack the other side!"],
          ["Why did the chicken cross the road?", "To get to the other side!"],
          ["What do you call a fish without eyes?", "A fsh!"],
          ["Why did the scarecrow win an award?", "Because he was outstanding in his field!"],
          ["What do you call cheese that is not yours?", "Nacho cheese!"]
        ]
        const f = fallbacks[Math.floor(Math.random() * fallbacks.length)]
        setup = f[0]
        punchline = f[1]
      }

      const joke = `${setup}\n\n${punchline}`

      // pick random template every time - 50 different people memes
      const template = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)]

      // meme image OF the joke - setup top, punchline bottom
      const imageUrl = `https://api.memegen.link/images/${template}/${encodeURIComponent(clean(setup))}/${encodeURIComponent(clean(punchline))}.jpg`

      const caption = `◈ ${toSmallCaps("joke time")}\n\n${joke}\n\n> sᴛᴏʀᴍ ᴄʏʙᴇʀ ᴍᴅ`

      try {
        await sock.sendMessage(chatId, {
          image: { url: imageUrl },
          caption: caption
        }, { quoted })
      } catch {
        // if meme image fails, still send text - never crash
        await reply(`◈ joke time\n\n${joke}\n\n> storm cyber md`)
      }

    } catch (e) {
      console.log('[ᴊᴏᴋᴇ ᴇʀʀᴏʀ]', e?.message || e)
      try { await reply('❌ could not fetch joke, try again.') } catch {}
    }
  }
}
