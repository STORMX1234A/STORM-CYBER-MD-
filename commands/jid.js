export default {
  name: 'jid',
  description: 'Get JID of this chat / channel / group',

  execute: async (sock, m, args) => {
    const quoted = m.quoted?.key?.remoteJid || m.quoted?.key?.participant || null
    const chatJid = m.chat

    let type = 'ᴘʀɪᴠᴀᴛᴇ'
    if (chatJid.endsWith('@g.us')) type = 'ɢʀᴏᴜᴘ'
    if (chatJid.endsWith('@newsletter')) type = 'ᴄʜᴀɴɴᴇʟ / ɴᴇᴡsʟᴇᴛᴛᴇʀ'
    if (chatJid.endsWith('@broadcast')) type = 'ʙʀᴏᴀᴅᴄᴀsᴛ'
    if (chatJid.endsWith('@s.whatsapp.net')) type = 'ᴘʀɪᴠᴀᴛᴇ'

    let text = `🆔 ᴄʜᴀᴛ ᴊɪᴅ\n\n📦 ᴛʏᴘᴇ: ${type}\n🆔 ᴊɪᴅ: ${chatJid}`

    if (quoted) {
      text += `\n\n💬 ǫᴜᴏᴛᴇᴅ ᴊɪᴅ:\n${quoted}`
    }

    if (m.isGroup && m.participant) {
      text += `\n\n👤 ʏᴏᴜʀ ᴊɪᴅ:\n${m.participant}`
    }

    return m.reply(text)
  }
}
