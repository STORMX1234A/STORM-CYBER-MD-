export function createTelegramMenu({
  Markup,
  GROUP_LINK,
  CHANNEL_LINK,
  OWNER_LINK,
  toSmallCaps,
  doReply,
  getBotPhoto
}) {
  async function sendMainMenu(ctx) {
    const now = new Date()

    const dateStr =
      `${now.getDate()} ${now.getMonth() + 1} ${now.getFullYear()}`

    const user = ctx.from?.first_name || 'User'

    const msg = `<blockquote>━━━━━━━━━━━━━━━━━━━━━━━━❐
┃╔══════════════════════❒
┃║ ★┏━━━━━(ʙᴏᴛ ɪɴғᴏ)━━━━❐
┃║ ★│ ➣ ${toSmallCaps('BOT : STORM CYBER MD')}
┃║ ★│ ➣ ${toSmallCaps('VERSION : 3.0.0')}
┃║ ★│ ➣ ${toSmallCaps('DEV : STORM X')}
┃║ ★└─────
┃║ ★┌─── ( ᴄᴏᴍᴍᴀɴᴅs )━━━━❐
┃║ ★│ ➣ /pair - ${toSmallCaps('CONNECT A NUMBER')}
┃║ ★│ ➣ /session - ${toSmallCaps('CHECK YOUR SESSION')}
┃║ ★│ ➣ /disconnect - ${toSmallCaps('DISCONNECT')}
┃║ ★│ ➣ /list - ${toSmallCaps('VIEW SESSIONS')}
┃║ ★│ ➣ /dev - ${toSmallCaps('CONTACT DEVELOPER')}
┃║ ★│ ➣ /runtime - ${toSmallCaps('CHECK BOT UPTIME')}
┃║ ★╰═══════════════════❐
┃╚══════════════════════❒
┗━━━━━━━━━━━━━━━━━━━━━━━❐</blockquote>`

    const photo = await getBotPhoto(ctx)

    const keyboard = Markup.inlineKeyboard([
      [
        Markup.button.url('👥 Group', GROUP_LINK),
        Markup.button.url('📢 Channel', CHANNEL_LINK)
      ],
      [
        Markup.button.url('👑 Owner', OWNER_LINK)
      ]
    ])

    const replyOptions = {
      parse_mode: 'HTML',
      ...keyboard,
      ...doReply(ctx)
    }

    if (photo && msg.length <= 1024) {
      await ctx.replyWithPhoto(photo, {
        caption: msg,
        ...replyOptions
      })
    } else {
      if (photo) {
        await ctx.replyWithPhoto(photo, doReply(ctx))
      }

      await ctx.reply(msg, replyOptions)
    }
  }

  return sendMainMenu
}
