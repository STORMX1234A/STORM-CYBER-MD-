// ======================================
// TELEGRAM INFO COMMANDS
// ======================================

export function registerInfoCommands(bot, deps) {
  const {
    Markup,
    OWNER_LINK,
    toSmallCaps,
    doReply,
    delay,
    runtime,
    isJoined,
    sendJoinLock
  } = deps

  // RUNTIME COMMAND
  bot.command('runtime', async ctx => {
    if (
      ctx.chat?.type === 'private' &&
      !await isJoined(ctx)
    ) {
      return sendJoinLock(ctx)
    }

    const check = await ctx.reply(
      toSmallCaps('⏳️ checking server...'),
      doReply(ctx)
    )

    await delay(600)

    const { d, h, m, s } = runtime()

    const txt = toSmallCaps(
      `✅ THE BOT HAS BEEN RUNNING FOR ${d}D ${h}H ${m}M ${s}S`
    )

    try {
      await ctx.telegram.editMessageText(
        ctx.chat.id,
        check.message_id,
        undefined,
        txt
      )
    } catch {
      await ctx.reply(txt, doReply(ctx))
    }
  })

  // DEVELOPER COMMAND
  bot.command('dev', async ctx => {
    if (
      ctx.chat?.type === 'private' &&
      !await isJoined(ctx)
    ) {
      return sendJoinLock(ctx)
    }

    const txt = `🧑‍💻 𝐒𝐓𝐎𝐑𝐌 𝐗 - 𝐃𝐄𝐕𝐄𝐋𝐎𝐏𝐄𝐑

𝐂𝐎𝐍𝐓𝐀𝐂𝐓 𝐓𝐇𝐄 𝐃𝐄𝐕𝐄𝐋𝐎𝐏𝐄𝐑
𝐅𝐎𝐑 𝐇𝐄𝐋𝐏, 𝐁𝐔𝐒𝐈𝐍𝐄𝐒𝐒 & 𝐂𝐎𝐋𝐋𝐀𝐁𝐎𝐑𝐀𝐓𝐈𝐎𝐍`

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.url('💬 Contact STORM X', OWNER_LINK)
      ]
    ])

    await ctx.reply(txt, {
      ...keyboard,
      ...doReply(ctx)
    })
  })
}
