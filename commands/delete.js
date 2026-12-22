export default {
  name: 'delete',
  aliases: ['del', 'd'],

  execute: async (sock, m, args, ctx = {}) => {
    const chatId = m.chat || m.key?.remoteJid
    const isGroup = Boolean(chatId?.endsWith('@g.us'))

    const normalizeJid = value =>
      String(value || '').trim().toLowerCase().split(':')[0]

    const toNum = value =>
      String(value || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '')

    const isAdminParticipant = p => Boolean(
      p?.admin === 'admin' ||
      p?.admin === 'superadmin' ||
      p?.isAdmin === true
    )

    const reply = text => sock.sendMessage(
      chatId,
      { text },
      { quoted: m.key ? m : undefined }
    )

    const react = async emoji => {
      try {
        if (m.key) {
          await sock.sendMessage(chatId, {
            react: { text: emoji, key: m.key }
          })
        }
      } catch {}
    }

    try {
      if (!chatId) return

      // OWNER CHECK: includes the linked bot account.
      const isBotOwner = Boolean(
        ctx.isDevOwner ||
        ctx.isOwner ||
        m.isDevOwner ||
        m.isOwner
      )

      const senderCandidates = [
        m.sender,
        m.key?.participant,
        m.key?.participantAlt,
        m.senderAlt
      ].filter(Boolean)

      const senderJids = senderCandidates.map(normalizeJid)
      const senderNumbers = senderCandidates.map(toNum).filter(Boolean)

      let isGroupAdmin = false
      let isBotAdmin = false
      let metadata = null

      if (isGroup) {
        metadata = await sock.groupMetadata(chatId)
        const participants = metadata.participants || []

        const senderParticipant = participants.find(p => {
          const jids = [
            p.id, p.jid, p.lid, p.phoneNumber
          ].filter(Boolean).map(normalizeJid)

          const numbers = [
            p.id, p.jid, p.phoneNumber
          ].filter(Boolean).map(toNum).filter(Boolean)

          return (
            jids.some(j => senderJids.includes(j)) ||
            numbers.some(n => senderNumbers.includes(n))
          )
        })

        isGroupAdmin = isAdminParticipant(senderParticipant)

        if (metadata.owner) {
          const ownerJid = normalizeJid(metadata.owner)
          const ownerNum = toNum(metadata.owner)

          if (
            senderJids.includes(ownerJid) ||
            senderNumbers.includes(ownerNum)
          ) {
            isGroupAdmin = true
          }
        }

        const botJids = [
          sock.user?.id,
          sock.user?.lid
        ].filter(Boolean).map(normalizeJid)

        const botNumbers = [
          sock.user?.id,
          sock.user?.lid
        ].filter(Boolean).map(toNum)

        const botParticipant = participants.find(p => {
          const jids = [
            p.id, p.jid, p.lid, p.phoneNumber
          ].filter(Boolean).map(normalizeJid)

          const numbers = [
            p.id, p.jid, p.phoneNumber
          ].filter(Boolean).map(toNum).filter(Boolean)

          return (
            jids.some(j => botJids.includes(j)) ||
            numbers.some(n => botNumbers.includes(n))
          )
        })

        isBotAdmin = isAdminParticipant(botParticipant)
      }

      console.log('[STORM DELETE V2] Permission check:', {
        isBotOwner,
        isGroupAdmin,
        isBotAdmin,
        isGroup
      })

      // OWNER OR GROUP ADMIN ONLY. NO SUDO.
      const allowed = isBotOwner || (isGroup && isGroupAdmin)

      if (!allowed) {
        await react('⛔')
        return reply(
          isGroup
            ? '⛔ STORM DELETE V2: Group admins and bot owner only.'
            : '⛔ STORM DELETE V2: Bot owner only in private chat.'
        )
      }

      // FIND THE REPLIED MESSAGE.
      const rawMessage = ctx.msg || m
      const info =
        rawMessage.message?.extendedTextMessage?.contextInfo ||
        m.message?.extendedTextMessage?.contextInfo ||
        m.msg?.contextInfo ||
        m.quoted?.contextInfo

      let quotedKey =
        m.quoted?.fakeObj?.key ||
        m.quoted?.key ||
        m.quoted?.message?.key ||
        null

      if (!quotedKey && info?.stanzaId) {
        const participant = info.participant || undefined
        const botJids = [
          sock.user?.id,
          sock.user?.lid
        ].filter(Boolean).map(normalizeJid)

        quotedKey = {
          remoteJid: chatId,
          id: info.stanzaId,
          fromMe: Boolean(
            participant && botJids.includes(normalizeJid(participant))
          ),
          participant
        }
      }

      if (!quotedKey?.id) {
        await react('❓')
        return reply(
          '❓ STORM DELETE V2: Reply to a message first.\nUsage: .delete'
        )
      }

      // Bot must be admin to delete another person's group message.
      if (isGroup && !isBotAdmin && !quotedKey.fromMe) {
        await react('⛔')
        return reply(
          '⛔ STORM DELETE V2: I need group admin permission to delete another person’s message.'
        )
      }

      await sock.sendMessage(chatId, {
        delete: quotedKey
      })

      await react('🗑️')
      console.log('[STORM DELETE V2] DELETE REQUEST SENT')

    } catch (error) {
      console.error('[STORM DELETE V2 ERROR]', error)

      await react('❌')
      return reply(
        '❌ STORM DELETE V2: Failed. Check the Termux error.'
      )
    }
  }
}
