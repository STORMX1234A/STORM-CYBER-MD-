
// ======================================
// STORM CYBER MD - JOIN LOCK
// ======================================

function toSmallCaps(text) {
  const map = {
    a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ғ',
    g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ',
    m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ',
    s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x',
    y:'ʏ', z:'ᴢ'
  }

  return String(text ?? '')
    .toLowerCase()
    .split('')
    .map(c => map[c] || c)
    .join('')
}

const format = text => toSmallCaps(text)

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const REQUIRED_DESTINATIONS = [
  {
    name: 'STORM X CHANNEL',
    id: '-1004422840019',
    link: 'https://t.me/storm_cyber_md_channel',
    label: '@storm_cyber_md_channel'
  },
  {
    name: 'STORM X GROUP',
    id: '-1004481999858',
    link: 'https://t.me/+8XJN9NgIoPM1MmQ0',
    label: 'STORM X GROUP'
  },
  {
    name: 'DARK NOVA LABS',
    id: '-1005810932184',
    link: 'https://t.me/dark_nova_labs',
    label: '@dark_nova_labs'
  }
]

export function createTelegramJoin({
  Markup,
  doReply,
  getBotPhoto
}) {
  // Get the configured bot profile picture
  async function resolveBotPhoto(ctx) {
    try {
      const existingPhoto = await getBotPhoto?.(ctx)
      if (existingPhoto) return existingPhoto
    } catch (error) {
      console.log('[JOIN] Photo lookup failed:', error.message)
    }

    try {
      const me = await ctx.telegram.getMe()
      const result = await ctx.telegram.getUserProfilePhotos(
        me.id,
        0,
        1
      )

      const photos = result.photos?.[0] || []
      const largestPhoto = photos[photos.length - 1]

      if (largestPhoto?.file_id) {
        return largestPhoto.file_id
      }
    } catch (error) {
      console.log('[JOIN] Profile photo lookup failed:', error.message)
    }

    throw new Error('Bot profile picture is unavailable.')
  }

  function isMemberStatus(member) {
    if (!member) return false

    if (['member', 'administrator', 'creator'].includes(member.status)) {
      return true
    }

    return member.status === 'restricted' && member.is_member === true
  }

  async function getMembership(ctx) {
    if (!ctx.from) {
      return REQUIRED_DESTINATIONS.map(destination => ({
        ...destination,
        joined: false,
        error: true
      }))
    }

    const results = []

    for (const destination of REQUIRED_DESTINATIONS) {
      try {
        const member = await ctx.telegram.getChatMember(
          destination.id,
          ctx.from.id
        )

        results.push({
          ...destination,
          joined: isMemberStatus(member),
          error: false
        })
      } catch (error) {
        console.log(
          `[JOIN] Membership check failed for ${destination.name}:`,
          error.message
        )

        results.push({
          ...destination,
          joined: false,
          error: true
        })
      }
    }

    return results
  }

  async function isJoined(ctx) {
    if (ctx.chat && ctx.chat.type !== 'private') return true
    if (!ctx.from) return false

    const results = await getMembership(ctx)

    return results.every(item => item.joined && !item.error)
  }

  // All join links and Verify button stay visible
  function joinKeyboard() {
    return Markup.inlineKeyboard([
      [
        Markup.button.url(
          format('👥 GROUP'),
          REQUIRED_DESTINATIONS[1].link
        )
      ],
      [
        Markup.button.url(
          format('📢 CHANNEL 1'),
          REQUIRED_DESTINATIONS[0].link
        ),
        Markup.button.url(
          format('🌌 CHANNEL 2'),
          REQUIRED_DESTINATIONS[2].link
        )
      ],
      [
        Markup.button.callback(
          format('✅ VERIFY'),
          'verify_join'
        )
      ]
    ])
  }

  function startKeyboard() {
    return Markup.inlineKeyboard([
      [
        Markup.button.callback(
          format('🚀 START BOT'),
          'start_menu'
        )
      ]
    ])
  }

  // Send the initial lock with the bot profile picture.
  // When editing, NEVER send a replacement message.
  async function sendPhotoCard(ctx, caption, keyboard, edit = false) {
    if (edit) {
      try {
        await ctx.editMessageCaption(caption, {
          parse_mode: 'HTML',
          ...keyboard
        })

        return true
      } catch (error) {
        console.log(
          '[JOIN] Existing lock could not be edited:',
          error.message
        )

        return false
      }
    }

    const photo = await resolveBotPhoto(ctx)

    await ctx.replyWithPhoto(photo, {
      caption,
      parse_mode: 'HTML',
      ...keyboard,
      ...(doReply?.(ctx) || {})
    })

    return true
  }

  function makeProgressText(user, results) {
    const joined = results.filter(item => item.joined)
    const pending = results.filter(item => !item.joined)

    let message = `HEY §USER§!\n\n`

    if (joined.length === 0) {
      message +=
        "🚫 YOU HAVEN'T JOINED ANY REQUIRED DESTINATIONS YET.\n\n"
    } else {
      message +=
        '⚠️ YOU STILL NEED TO JOIN ALL REQUIRED DESTINATIONS.\n\n'
    }

    message += '━━━━━━━━━━━━━━━━━━\n'
    message += '✅ JOINED:\n'

    if (joined.length) {
      joined.forEach((item, index) => {
        const destinationIndex = REQUIRED_DESTINATIONS.findIndex(
          destination => destination.id === item.id
        )

        message += `${index + 1}. §${destinationIndex}§\n`
      })
    } else {
      message += 'None yet.\n'
    }

    message += '\n━━━━━━━━━━━━━━━━━━\n'
    message += '⏳ PENDING:\n'

    if (pending.length) {
      pending.forEach((item, index) => {
        const destinationIndex = REQUIRED_DESTINATIONS.findIndex(
          destination => destination.id === item.id
        )

        message += `${index + 1}. §${destinationIndex}§\n`
      })
    } else {
      message += 'None.\n'
    }

    message +=
      '\n━━━━━━━━━━━━━━━━━━\n' +
      'Join every destination, then press VERIFY MEMBERSHIP.'

    if (results.some(item => item.error)) {
      message +=
        '\n\n⚠️ SOME MEMBERSHIPS COULD NOT BE VERIFIED. PLEASE TRY AGAIN.'
    }

    let output = format(message)

    output = output.replace(
      '§user§',
      escapeHtml(format(user))
    )

    for (let i = 0; i < REQUIRED_DESTINATIONS.length; i++) {
      const destination = REQUIRED_DESTINATIONS[i]

      output = output.replaceAll(
        `§${i}§`,
        `<a href="${escapeHtml(destination.link)}">${escapeHtml(destination.label)}</a>`
      )
    }

    return output
  }

  // Main join-lock handler
  async function sendJoinLock(ctx, options = {}) {
    const { progress = false, edit = false } = options
    const user = ctx.from?.first_name || 'USER'

    // Initial lock
    if (!progress) {
      const message = format(
        `👋 WELCOME ${escapeHtml(user)}!\n\n` +
        '🔐 TO UNLOCK THE BOT, JOIN ALL THREE REQUIRED DESTINATIONS.\n\n' +
        '1. STORM X CHANNEL\n' +
        '2. STORM X GROUP\n' +
        '3. DARK NOVA LABS\n\n' +
        'JOIN THEM BELOW AND PRESS VERIFY MEMBERSHIP.'
      )

      return sendPhotoCard(
        ctx,
        message,
        joinKeyboard(),
        edit
      )
    }

    // Verify all memberships
    const results = await getMembership(ctx)

    const allJoined = results.every(
      item => item.joined && !item.error
    )

    // Successful verification: edit the same lock
    if (allJoined) {
      const message = format(
        '🎉 ACCESS GRANTED!\n\n' +
        'YOU HAVE SUCCESSFULLY JOINED ALL REQUIRED CHANNELS AND GROUPS.\n\n' +
        'YOUR BOT ACCESS IS NOW UNLOCKED.'
      )

      return sendPhotoCard(
        ctx,
        message,
        startKeyboard(),
        edit
      )
    }

    // Incomplete verification: edit same lock,
    // keeping all three links and Verify button.
    const message = makeProgressText(user, results)

    return sendPhotoCard(
      ctx,
      message,
      Markup.inlineKeyboard([
        [
          Markup.button.callback(
            format('✅ VERIFY MEMBERSHIP'),
            'verify_join'
          )
        ]
      ]),
      edit
    )
  }

  return {
    isJoined,
    sendJoinLock
  }
}

// ======================================
// TELEGRAM JOIN CALLBACK HANDLERS
// ======================================

export function registerTelegramJoinHandlers(bot, options = {}) {
  const {
    resumeHandoff,
    isJoined,
    sendJoinLock,
    sendMainMenu
  } = options

  if (!bot || typeof bot.start !== 'function') {
    throw new Error('[JOIN] Invalid Telegram bot instance')
  }

  if (
    typeof isJoined !== 'function' ||
    typeof sendJoinLock !== 'function'
  ) {
    throw new Error('[JOIN] Missing membership functions')
  }

  // /start
  bot.start(async ctx => {
    try {
      const payload = ctx.startPayload || ''

      if (
        ctx.chat?.type === 'private' &&
        !(await isJoined(ctx))
      ) {
        return await sendJoinLock(ctx)
      }

      if (typeof resumeHandoff === 'function') {
        const resumed = await resumeHandoff(ctx, payload)
        if (resumed) return
      }

      if (typeof sendMainMenu === 'function') {
        return await sendMainMenu(ctx)
      }

      return ctx.reply('WELCOME!')
    } catch (error) {
      console.error('[JOIN] Start handler error:', error.message)
      return ctx.reply('Something went wrong. Please try again.')
    }
  })

  // Verify button
  bot.action('verify_join', async ctx => {
    try {
      await ctx.answerCbQuery('Checking membership...')

      return await sendJoinLock(ctx, {
        progress: true,
        edit: true
      })
    } catch (error) {
      console.error('[JOIN] Verification error:', error.message)
    }
  })

  // Start button after successful verification
  bot.action('start_menu', async ctx => {
    try {
      if (!(await isJoined(ctx))) {
        await ctx.answerCbQuery(
          'Please join all required destinations.',
          { show_alert: true }
        )

        return await sendJoinLock(ctx)
      }

      await ctx.answerCbQuery('Access granted!')

      if (typeof sendMainMenu === 'function') {
        return await sendMainMenu(ctx)
      }
    } catch (error) {
      console.error('[JOIN] Start menu error:', error.message)
    }
  })

  console.log('[JOIN] Telegram join handlers registered.')
}

