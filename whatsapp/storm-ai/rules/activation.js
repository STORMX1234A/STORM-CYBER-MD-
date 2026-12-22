export const STORM_AI_ACTIVATION = {
  wakeWords: [
    'storm',
    'storm ai'
  ],

  requireAtBeginning: true,

  allowNaturalLanguageWithoutPrefix: true,

  requireCurrentBotPrefixForCommands: true,

  ignoreCasualMentions: true,

  examples: {
    activate: [
      'Storm, what is the bot uptime?',
      'Storm AI, explain antilink.'
    ],

    ignore: [
      'I like Storm.',
      'When will Thor get the storm?'
    ]
  },

  greetingOnBareWakeWord: true,

  continueConversationOnReply: true
}
