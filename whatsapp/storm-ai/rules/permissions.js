export const STORM_AI_PERMISSIONS = {
  inspectActualCommandPermissions: true,

  roles: {
    devOnly: ['isDevOwner'],
    ownerOnly: [
      'isOwner',
      'isSubBotOwner',
      'isSudo',
      'isDevOwner'
    ],
    adminOnly: [
      'isSenderAdmin',
      'isOwner',
      'isSubBotOwner',
      'isSudo',
      'isDevOwner'
    ],
    botAdminNeeded: ['isBotAdmin']
  },

  respectCommandRestrictions: [
    'groupOnly',
    'privateOnly',
    'devOnly',
    'ownerOnly',
    'adminOnly',
    'botAdminNeeded'
  ],

  rules: [
    'Never bypass command permission checks.',
    'Inspect command source locally for additional permission checks.',
    'Use the current connected bot context.',
    'Never use another bot session permissions.',
    'Ask which command when multiple commands match.',
    'Never execute a command based only on typo detection.',
    'Ask for confirmation before disruptive actions.',
    'Use the normal command execution pipeline.'
  ]
}
