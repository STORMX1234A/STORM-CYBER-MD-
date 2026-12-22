const botPermissions = new Map()

function normalizeBot(botNumber) {
  return String(botNumber || '').replace(/\D/g, '')
}

export function registerPermissionBot(botNumber) {
  const botId = normalizeBot(botNumber)

  if (!botId) {
    throw new Error('[Permission Guard] Bot number is required.')
  }

  if (!botPermissions.has(botId)) {
    botPermissions.set(botId, {
      botNumber: botId,
      owners: new Set(),
      sudoUsers: new Set(),
      admins: new Set()
    })
  }

  return botPermissions.get(botId)
}

export function setBotOwner(botNumber, userNumber) {
  const bot = registerPermissionBot(botNumber)
  const user = normalizeBot(userNumber)

  if (!user) throw new Error('[Permission Guard] Invalid owner.')

  bot.owners.add(user)
  return true
}

export function addSudoUser(botNumber, userNumber) {
  const bot = registerPermissionBot(botNumber)
  const user = normalizeBot(userNumber)

  if (!user) return false

  bot.sudoUsers.add(user)
  return true
}

export function removeSudoUser(botNumber, userNumber) {
  const bot = registerPermissionBot(botNumber)
  return bot.sudoUsers.delete(normalizeBot(userNumber))
}

export function updateGroupAdmin(botNumber, userNumber, isAdmin) {
  const bot = registerPermissionBot(botNumber)
  const user = normalizeBot(userNumber)

  if (!user) return false

  if (isAdmin) {
    bot.admins.add(user)
  } else {
    bot.admins.delete(user)
  }

  return true
}

export function checkPermission(botNumber, userNumber, required = 'owner') {
  const bot = registerPermissionBot(botNumber)
  const user = normalizeBot(userNumber)

  if (!user) return false

  switch (required) {
    case 'owner':
      return bot.owners.has(user)

    case 'sudo':
      return bot.owners.has(user) || bot.sudoUsers.has(user)

    case 'admin':
      return (
        bot.owners.has(user) ||
        bot.sudoUsers.has(user) ||
        bot.admins.has(user)
      )

    case 'user':
      return true

    default:
      return false
  }
}

export function getPermissionStatus(botNumber) {
  const bot = botPermissions.get(normalizeBot(botNumber))

  if (!bot) return null

  return {
    botNumber: bot.botNumber,
    ownerCount: bot.owners.size,
    sudoCount: bot.sudoUsers.size,
    adminCount: bot.admins.size
  }
}

export function removePermissionBot(botNumber) {
  return botPermissions.delete(normalizeBot(botNumber))
}
