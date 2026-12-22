import fs from 'node:fs'
import {
  getAllCommands,
  getCommand,
  getCommandSource
} from '../lib/loader.js'
import { analyzeStormCommand } from './storm-ai/commandAnalyzer.js'

function normalize(value) {
  return String(value || '').toLowerCase().trim()
}

function getAcceptedAliases(plugin) {
  const primary = normalize(plugin?.name)

  const declared = [
    ...(Array.isArray(plugin?.aliases) ? plugin.aliases : []),
    ...(Array.isArray(plugin?.alias) ? plugin.alias : [])
  ]

  return [...new Set(declared.map(normalize))]
    .filter(alias =>
      alias &&
      alias !== primary &&
      getCommand(alias) === plugin
    )
}

function redactSecrets(source) {
  return String(source || '')
    .replace(
      /((?:api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|password|passwd|secret)\s*[:=]\s*)(['"`])[^'"`\r\n]*\2/gi,
      '$1[REDACTED]'
    )
    .replace(
      /(Bearer\s+)[A-Za-z0-9._~+\/-]{12,}/gi,
      '$1[REDACTED]'
    )
}

function collectPermissionSignals(plugin, source) {
  const signals = []
  const code = String(source || '')

  const metadataChecks = [
    ['devOnly', 'Developer-only'],
    ['ownerOnly', 'Owner-only'],
    ['adminOnly', 'Group-admin-only'],
    ['botAdminNeeded', 'Bot must be a group admin'],
    ['groupOnly', 'Group-only'],
    ['privateOnly', 'Private-chat-only']
  ]

  for (const [field, label] of metadataChecks) {
    if (plugin?.[field] === true) signals.push(label)
  }

  const checks = [
    [/\b(?:m|ctx)\??\.?(?:isOwner|isSubBotOwner)\b/i, 'Code references bot-owner permission'],
    [/\b(?:m|ctx)\??\.?(?:isDevOwner)\b/i, 'Code references developer permission'],
    [/\b(?:m|ctx)\??\.?(?:isSudo)\b/i, 'Code references sudo permission'],
    [/\b(?:m|ctx)\??\.?(?:isSenderAdmin)\b/i, 'Code references sender-admin permission'],
    [/\b(?:m|ctx)\??\.?(?:isBotAdmin)\b/i, 'Code references bot-admin permission']
  ]

  for (const [pattern, label] of checks) {
    if (pattern.test(code) && !signals.includes(label)) {
      signals.push(label)
    }
  }

  const ownerGuard =
    /if\s*\([\s\S]{0,220}(?:!\s*(?:m|ctx)\??\.(?:isOwner|isSubBotOwner|isDevOwner|isSudo)|(?:m|ctx)\??\.(?:isOwner|isSubBotOwner|isDevOwner|isSudo)\s*===?\s*false)[\s\S]{0,180}\)\s*(?:\{\s*)?(?:return|throw)/i

  const adminGuard =
    /if\s*\([\s\S]{0,220}(?:!\s*(?:m|ctx)\??\.(?:isSenderAdmin|isBotAdmin)|(?:m|ctx)\??\.(?:isSenderAdmin|isBotAdmin)\s*===?\s*false)[\s\S]{0,180}\)\s*(?:\{\s*)?(?:return|throw)/i

  if (ownerGuard.test(code)) {
    signals.push('Possible internal owner/developer/sudo restriction')
  }

  if (adminGuard.test(code)) {
    signals.push('Possible internal administrator restriction')
  }

  return [...new Set(signals)]
}

function safePluginDetails(plugin) {
  return {
    name: String(plugin?.name || ''),
    aliases: getAcceptedAliases(plugin),
    category: String(plugin?.category || 'general'),
    description: String(
      plugin?.desc || plugin?.description || 'No description provided'
    ),
    usage: String(plugin?.usage || plugin?.help || '')
  }
}

// Inspect command source locally. Never return source text or its file path.
export function inspectStormCommand(commandName) {
  const plugin = getCommand(commandName)
  if (!plugin) return null

  const details = safePluginDetails(plugin)
  const sourcePath = getCommandSource(details.name)
  let source = ''

  if (
    typeof sourcePath === 'string' &&
    /\.m?js$/i.test(sourcePath) &&
    fs.existsSync(sourcePath)
  ) {
    try {
      source = fs.readFileSync(sourcePath, 'utf8').slice(0, 40000)
    } catch {
      source = ''
    }
  }

  const permissions = collectPermissionSignals(plugin, source)
  const sourceAvailable = Boolean(source.trim())

  let executorSource = ''

  try {
    if (typeof plugin.execute === 'function') {
      executorSource = Function.prototype.toString
        .call(plugin.execute)
        .slice(0, 40000)
    }
  } catch {
    executorSource = ''
  }

  const analysis = analyzeStormCommand({
    plugin,
    commandSource: source,
    executorSource
  })

  source = ''
  executorSource = ''

  return {
    ...details,
    permissions,
    sourceAvailable,
    ...analysis
  }
}

// Cached command intelligence. Source inspection stays local.
let knowledgeByName = new Map()
let knowledgeAliases = new Map()
let knowledgeBuild = Promise.resolve()

export async function refreshStormKnowledgeIndex() {
  const build = async () => {
    const nextKnowledge = new Map()
    const nextAliases = new Map()
    const entries = [...getAllCommands().entries()]
    const batchSize = 20

    for (let i = 0; i < entries.length; i += batchSize) {
      for (const [registeredName, plugin] of entries.slice(i, i + batchSize)) {
        const primaryName = normalize(plugin?.name || registeredName)
        if (!primaryName) continue

        const details = inspectStormCommand(primaryName)
        if (!details) continue

        nextKnowledge.set(primaryName, details)
        nextAliases.set(primaryName, primaryName)

        for (const alias of getAcceptedAliases(plugin)) {
          if (!nextAliases.has(alias)) {
            nextAliases.set(alias, primaryName)
          }
        }
      }

      // Let WhatsApp and other tasks continue between batches.
      await new Promise(resolve => setImmediate(resolve))
    }

    // Replace the old index only after the new one is complete.
    knowledgeByName = nextKnowledge
    knowledgeAliases = nextAliases

    return knowledgeByName.size
  }

  const pending = knowledgeBuild.then(build, build)
  knowledgeBuild = pending.catch(() => {})
  return pending
}

export function getStormCommandKnowledge(commandName) {
  const key = normalize(commandName)
  const primaryName = knowledgeAliases.get(key) || key
  return knowledgeByName.get(primaryName) || null
}

function editDistance(a, b) {
  const row = Array.from(
    { length: b.length + 1 },
    (_, i) => i
  )

  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]
    row[0] = i

    for (let j = 1; j <= b.length; j++) {
      const saved = row[j]

      row[j] = Math.min(
        row[j] + 1,
        row[j - 1] + 1,
        previous + (a[i - 1] === b[j - 1] ? 0 : 1)
      )

      previous = saved
    }
  }

  return row[b.length]
}

// Find commands by name, alias, partial match or likely typo.
export function searchStormCommands(query, limit = 8) {
  const needle = normalize(query)
  if (!needle) return []

  const all = getAllCommands()
  const matches = []

  for (const [name, plugin] of all) {
    const aliases = getAcceptedAliases(plugin)
    const names = [normalize(plugin?.name || name), ...aliases]
      .filter(Boolean)
    let score = 999

    for (const candidate of names) {
      if (candidate === needle) {
        score = Math.min(score, 0)
      } else if (
        candidate.startsWith(needle) ||
        needle.startsWith(candidate)
      ) {
        score = Math.min(
          score,
          1 + Math.abs(candidate.length - needle.length)
        )
      } else if (
        candidate.includes(needle) ||
        needle.includes(candidate)
      ) {
        score = Math.min(
          score,
          3 + Math.abs(candidate.length - needle.length)
        )
      } else if (
        Math.abs(candidate.length - needle.length) <= 3
      ) {
        score = Math.min(
          score,
          5 + editDistance(needle, candidate)
        )
      }
    }

    if (score < 999) {
      matches.push({
        name: String(plugin.name || name),
        aliases,
        category: String(plugin.category || 'general'),
        description: String(
          plugin.desc || plugin.description || 'No description provided'
        ),
        score
      })
    }
  }

  return matches
    .sort((a, b) =>
      a.score - b.score || a.name.localeCompare(b.name)
    )
    .slice(0, Math.max(1, Math.min(Number(limit) || 8, 20)))
}

// Public-safe registry summary: no source paths or source code.
export function getStormCommandIndex() {
  return [...getAllCommands().values()].map(plugin => ({
    name: String(plugin.name || ''),
    aliases: getAcceptedAliases(plugin),
    category: String(plugin.category || 'general'),
    description: String(
      plugin.desc || plugin.description || 'No description provided'
    )
  }))
}

// General behavior-based command search using the live analyzed registry.
const INTENT_STOP_WORDS = new Set([
  'the', 'and', 'for', 'from', 'with', 'that', 'this',
  'my', 'our', 'your', 'their', 'can', 'you', 'please',
  'how', 'what', 'when', 'where', 'why', 'does', 'do',
  'is', 'are', 'to', 'in', 'on', 'of', 'a', 'an', 'into',
  'whether', 'command', 'commands', 'anti'
])

function intentTokens(value) {
  const text = Array.isArray(value)
    ? value.join(' ')
    : String(value ?? '')

  const words = text.toLowerCase().match(/[a-z0-9]+/g) || []

  return new Set(words.map(word => {
    if (word.length > 5 && word.endsWith('ies')) {
      return word.slice(0, -3) + 'y'
    }

    if (word.length > 6 && word.endsWith('ing')) {
      return word.slice(0, -3)
    }

    if (word.length > 5 && word.endsWith('ion')) {
      return word.slice(0, -3)
    }

    if (word.length > 4 && word.endsWith('ed')) {
      return word.slice(0, -2)
    }

    if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) {
      return word.slice(0, -1)
    }

    return word
  }))
}


// Connect everyday wording to specific command behaviours.
const INTENT_CONCEPTS = [
  ['link', ['link', 'links', 'url', 'urls', 'website', 'websites', 'hyperlink', 'hyperlinks', 'domain', 'domains', 'invite', 'invitation']],
  ['stop', ['stop', 'prevent', 'protect', 'protection', 'block', 'blocking', 'restrict', 'disable', 'delete', 'remove', 'enable', 'enabled', 'enabl', 'activate']],
  ['people', ['people', 'person', 'someone', 'anyone', 'member', 'members', 'participant', 'participants', 'user', 'users']],
  ['post', ['post', 'posting', 'publish', 'share', 'sharing', 'send', 'sending', 'upload', 'uploaded', 'uploads']],
  ['kick', ['kick', 'kicks', 'kicking', 'expel', 'ban', 'banning', 'remove', 'removal']],
  ['scan', ['scan', 'scanning', 'inspect', 'analyze', 'analyse']],
  ['image', ['image', 'images', 'photo', 'photos', 'picture', 'pictures']],
  ['video', ['video', 'videos', 'clip', 'clips']],
  ['file', ['file', 'files', 'document', 'documents', 'doc', 'attachment', 'attachments', 'media']],
  ['convert', ['turn', 'convert', 'converts', 'conversion', 'transform', 'change', 'generate']],
  ['download', ['download', 'downloads', 'downloading', 'fetch', 'retrieve']],
  ['status', ['check', 'show', 'status', 'statu', 'enabled', 'enabl', 'active', 'state', 'current']],
  ['group', ['group', 'groups', 'chat', 'community']],
  ['safety', ['safety', 'safe', 'security', 'malicious', 'dangerous', 'phishing']]
]

const INTENT_CONCEPT_LOOKUP = new Map(
  INTENT_CONCEPTS.flatMap(([concept, words]) =>
    words.map(word => [word, concept])
  )
)

const INTENT_EXTRA_STOP_WORDS = new Set([
  'who', 'whom', 'whose', 'something', 'anything',
  'please', 'want', 'wanted', 'make', 'made', 'thi',
  'get', 'got', 'use', 'using', 'keep', 'keeps'
])

function buildIntentGroups(query) {
  const tokens = [...intentTokens(query)].filter(word =>
    word.length > 2 &&
    !INTENT_STOP_WORDS.has(word) &&
    !INTENT_EXTRA_STOP_WORDS.has(word)
  )

  const groups = new Map()

  for (const token of tokens) {
    const concept = INTENT_CONCEPT_LOOKUP.get(token)

    if (concept) {
      if (!groups.has(concept)) {
        const words = INTENT_CONCEPTS.find(item => item[0] === concept)[1]
        groups.set(concept, new Set(words))
      }
    } else {
      groups.set(`term:${token}`, new Set([token]))
    }
  }

  return [...groups.entries()].map(([label, words]) => ({
    label,
    words
  }))
}

function hasMediaUploadEvidence(info, mediaConcept) {
  const metadata = intentTokens([
    info.category,
    info.description,
    info.usage
  ])

  const hasUpload = metadata.has('upload')
  const hasLink = metadata.has('link') || metadata.has('url')

  let hasMedia = false

  if (mediaConcept === 'image') {
    hasMedia = ['image', 'photo', 'picture'].some(word => metadata.has(word))
  } else if (mediaConcept === 'video') {
    hasMedia = metadata.has('video') || metadata.has('clip')
  } else if (mediaConcept === 'file') {
    hasMedia = ['file', 'document', 'doc', 'attachment'].some(word =>
      metadata.has(word)
    )
  }

  return hasUpload && hasLink && hasMedia
}

function hasDirectUrlDownloadEvidence(info) {
  const metadata = intentTokens([
    info.category,
    info.description,
    info.usage
  ])

  return metadata.has('download') && metadata.has('url')
}

function hasLinkStatusEvidence(info) {
  const metadata = intentTokens([
    info.category,
    info.description,
    info.usage
  ])

  return (
    (metadata.has('status') || metadata.has('statu') ||
      metadata.has('active') || metadata.has('enabl')) &&
    (metadata.has('link') || metadata.has('url'))
  )
}

export function searchStormCommandsByIntent(query, limit = 8) {
  const queryGroups = buildIntentGroups(query)

  if (queryGroups.length < 2 || !knowledgeByName.size) return []

  const documents = [...knowledgeByName.entries()].map(([name, info]) => {
    const fields = [
      { weight: 1.5, text: name },
      {
        weight: 1.2,
        text: [info.category, info.description, info.usage].join(' ')
      },
      { weight: 2.2, text: info.commandBehaviour },
      { weight: 4.5, text: info.runtimeBehaviour },
      { weight: 0.8, text: info.permissions },
      {
        weight: 0.6,
        text: [info.verifiedRules, info.detectedRules].join(' ')
      },
      { weight: 2.5, text: info.description },
      { weight: 0.6, text: info.aliases }
    ]

    const fieldSets = fields.map(field => ({
      weight: field.weight,
      tokens: intentTokens(field.text)
    }))

    return { name, info, fieldSets }
  })

  const conceptFrequency = new Map()

  for (const group of queryGroups) {
    let count = 0

    for (const document of documents) {
      const found = document.fieldSets.some(field =>
        [...group.words].some(word => field.tokens.has(word))
      )

      if (found) count++
    }

    conceptFrequency.set(group.label, count)
  }

  const matches = []
  const hasConcept = name =>
    queryGroups.some(group => group.label === name)

  const queryNeedsLinkEvidence = hasConcept('link')

  const mediaConcept = ['image', 'video', 'file'].find(hasConcept) || null

  // Media uploads must not be treated as link moderation.
  const queryNeedsLinkModeration =
    hasConcept('link') &&
    (
      hasConcept('stop') ||
      hasConcept('kick') ||
      (hasConcept('post') && !mediaConcept)
    ) &&
    !hasConcept('scan')

  const queryNeedsImageToLink =
    hasConcept('image') &&
    hasConcept('convert') &&
    hasConcept('link')

  const queryNeedsMediaToLink =
    hasConcept('link') &&
    hasConcept('post') &&
    Boolean(mediaConcept)

  const queryNeedsDirectUrlDownload =
    hasConcept('download') && hasConcept('link')

  const queryNeedsLinkStatus =
    hasConcept('link') && hasConcept('status')

  for (const document of documents) {
    let score = 0
    const matchedTerms = []

    for (const group of queryGroups) {
      let bestWeight = 0

      for (const field of document.fieldSets) {
        for (const word of group.words) {
          if (field.tokens.has(word)) {
            bestWeight = Math.max(bestWeight, field.weight)
          }
        }
      }

      if (!bestWeight) continue

      const frequency = conceptFrequency.get(group.label) || 0
      const rarity = Math.log(
        1 + (documents.length + 1) / (frequency + 1)
      )

      score += rarity * bestWeight

      matchedTerms.push(
        group.label.startsWith('term:')
          ? group.label.slice(5)
          : group.label
      )
    }

    const runtimeTokens = document.fieldSets[3]?.tokens || new Set()
    const hasRuntimeLinkDetection =
      runtimeTokens.has('link') &&
      (runtimeTokens.has('detect') || runtimeTokens.has('detection'))

    const hasMediaEvidence =
      mediaConcept && hasMediaUploadEvidence(document.info, mediaConcept)

    if (
      matchedTerms.length >= 2 &&
      (!queryNeedsLinkEvidence || matchedTerms.includes('link')) &&
      (!queryNeedsLinkModeration || hasRuntimeLinkDetection) &&
      (!queryNeedsImageToLink ||
        (
          matchedTerms.includes('image') &&
          matchedTerms.includes('link') &&
          hasMediaUploadEvidence(document.info, 'image')
        )) &&
      (!queryNeedsMediaToLink ||
        (
          matchedTerms.includes('link') &&
          matchedTerms.includes('post') &&
          matchedTerms.includes(mediaConcept) &&
          hasMediaEvidence
        )) &&
      (!queryNeedsDirectUrlDownload ||
        (
          matchedTerms.includes('download') &&
          matchedTerms.includes('link') &&
          hasDirectUrlDownloadEvidence(document.info)
        )) &&
      (!queryNeedsLinkStatus ||
        (
          matchedTerms.includes('link') &&
          matchedTerms.includes('status') &&
          hasLinkStatusEvidence(document.info)
        ))
    ) {
      matches.push({
        name: document.name,
        score,
        matchedTerms
      })
    }
  }

  return matches
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, Math.max(1, Math.min(Number(limit) || 8, 20)))
}
