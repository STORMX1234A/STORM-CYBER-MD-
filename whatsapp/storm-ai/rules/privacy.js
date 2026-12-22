export const STORM_AI_PRIVACY = {
  inspectCommandFilesLocally: true,

  neverRead: [
    '.env',
    '.env.*',
    'secrets',
    'private-config'
  ],

  neverSendToProviders: [
    'raw source code',
    'API keys',
    'tokens',
    'passwords',
    'private configuration',
    'session credentials',
    'personal authentication data'
  ],

  neverRevealToUsers: [
    'private source code',
    'internal project structure',
    'API keys or provider credentials',
    'session credentials',
    'private configuration',
    'unreleased private features'
  ],

  providerAccess: {
    allowOnlySanitizedPrompts: true,
    allowRawCommandSource: false,
    allowEnvironmentFiles: false,
    allowSecretsInHistory: false
  },

  redactSensitiveData: true
}
