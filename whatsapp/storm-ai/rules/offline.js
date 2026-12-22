export const STORM_AI_OFFLINE = {
  enabled: true,

  scope: 'per-connected-bot',
  persistState: true,

  authorizedRoles: [
    'isOwner',
    'isSubBotOwner'
  ],

  denyRoles: [
    'isSudo',
    'isSenderAdmin'
  ],

  commands: {
    goOffline: 'Storm go offline',
    wakeWithPrefix: '${prefix}storm back online',
    wakeWithoutPrefix: 'Storm AI online'
  },

  confirmation:
    'I AM GOING OFFLINE, TO BRING ME BACK ONLINE USE ${prefix}storm back online\n' +
    'OR STORM AI ONLINE',

  behavior: [
    'Only the actual owner of the connected bot can switch STORM AI offline.',
    'Only that owner can bring it back online.',
    'Admin, sudo and developer status alone grant no offline control.',
    'An owner remains authorized even if they also have another role.',
    'Offline state applies to the entire connected bot.',
    'While offline, STORM AI must not answer any user.',
    'Only the authorized owner wake-up messages are processed.',
    'Check offline state before typo detection and AI responses.',
    'Keep each connected bot offline state separate.'
  ],

  conversationRetention: {
    deleteAfterOfflineHours: 48,
    startFreshAfterExpiry: true
  }
}
