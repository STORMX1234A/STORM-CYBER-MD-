export default {
  name: 'sleep',
  description: 'Sleepy animation',

  execute: async (sock, m, args) => {
    const frames = [
      '🥱',
      '🥱 😴',
      '😴',
      '😴 💤',
      '😴 💤💤',
      '😴 💤💤💤',
      '😪 💤💤💤',
      '😴 💤💤💤💤',
      '🌙 😴 💤💤💤',
      '🌙 😴 💤💤💤💤',
      '💤 😴 💤',
      '😴 💤',
      '😴'
    ]

    const sent = await sock.sendMessage(m.chat, { text: frames[0] }, { quoted: m })

    for (let i = 1; i < frames.length; i++) {
      await new Promise(r => setTimeout(r, 800))
      try {
        await sock.sendMessage(m.chat, { text: frames[i], edit: sent.key })
      } catch {}
    }

    await new Promise(r => setTimeout(r, 800))
    try {
      await sock.sendMessage(m.chat, { text: '😴 💤💤💤', edit: sent.key })
    } catch {}
  }
}
