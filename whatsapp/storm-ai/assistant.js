import {
  generateStormAIResponse
} from './providers.js'

import { redactSensitiveText } from './sanitize.js'

import {
  getStormAIConversation,
  saveStormAIConversation,
  isStormAIOnline
} from './state.js'

import {
  STORM_AI_IDENTITY,
  STORM_AI_PRIVACY
} from './rules/index.js'

import {
  searchStormCommands,
  searchStormCommandsByIntent,
  getStormCommandKnowledge
} from '../commandAssistant.js'

const MAX_HISTORY = 12
const MAX_COMMAND_RESULTS = 5

function clean(value) {
  return redactSensitiveText(value).trim()
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function activationMatch(body) {
  const text = clean(body)

  const match = text.match(/^storm(?:\s+ai)?(?=$|[\s,:])/i)

  if (!match) return null

  return {
    activated: true,
    request: text.slice(match[0].length)
      .replace(/^[\s,:]+/, '')
      .trim()
  }
}

function isBareWake(request) {
  return !clean(request)
}

function safeMetadata(value, max = 350) {
  return clean(value)
    .replace(/(?:api[_-]?key|access[_-]?token|password|secret)\s*[:=]\s*\S+/gi, '[hidden]')
    .replace(/Bearer\s+\S+/gi, 'Bearer [hidden]')
    .slice(0, max)
}

export function getCommandContext(request, prefix) {
  const text = clean(request)
  const currentPrefix = clean(prefix)

  // Typo detection is allowed only with this bot's actual prefix.
  if (currentPrefix) {
    const commandPattern = new RegExp(
      `^${escapeRegex(currentPrefix)}([a-z0-9_-]+)\\b`,
      'i'
    )

    const match = text.match(commandPattern)

    if (match) {
      const results = searchStormCommands(match[1], 5)

      if (results.length && results[0].score > 0) {
        return {
          type: 'typo',
          typed: match[1],
          suggestions: results
            .filter(item => item.score <= results[0].score + 2)
            .slice(0, 4)
            .map(item => item.name)
        }
      }
    }
  }

  // Find exact command mentions and behavior-based intent matches.
const words = text.match(/[a-zA-Z][a-zA-Z0-9_-]{2,}/g) || []
const results = new Map()

const genericCommandWords = new Set([
  'image', 'images', 'photo', 'photos', 'picture', 'pictures',
  'media', 'url', 'urls', 'link', 'links', 'group', 'groups',
  'chat', 'website', 'websites', 'download', 'upload'
])

for (const word of words.slice(0, 12)) {
  const escapedWord = escapeRegex(word)
  const explicitPrefix = currentPrefix &&
    new RegExp(`(?:^|\\s)${escapeRegex(currentPrefix)}${escapedWord}(?=$|\\s)`, 'i').test(text)

  const explicitCommandPhrase =
    new RegExp(`\\b${escapedWord}\\s+command\\b`, 'i').test(text) ||
    new RegExp(`\\bcommand\\s+${escapedWord}\\b`, 'i').test(text)

  if (
    genericCommandWords.has(word.toLowerCase()) &&
    !explicitPrefix &&
    !explicitCommandPhrase
  ) {
    continue
  }

  for (const item of searchStormCommands(word, 5)) {
    if (item.score === 0) {
      results.set(item.name, {
        ...item,
        exactMatch: true,
        intentScore: 0,
        matchedTerms: [word.toLowerCase()]
      })
    }
  }
}

for (const item of searchStormCommandsByIntent(text, 12)) {
  const existing = results.get(item.name)

  results.set(item.name, {
    ...(existing || {}),
    ...item,
    exactMatch: Boolean(existing?.exactMatch),
    intentScore: item.score
  })
}

const commands = [...results.values()]
  .sort((a, b) =>
    Number(b.exactMatch) - Number(a.exactMatch) ||
    b.intentScore - a.intentScore ||
    a.name.localeCompare(b.name)
  )
  .slice(0, MAX_COMMAND_RESULTS)
  .map(item => {
    const details = getStormCommandKnowledge(item.name)
    if (!details) return null

    return {
      name: safeMetadata(details.name, 80),
      aliases: details.aliases
        .slice(0, 12)
        .map(alias => safeMetadata(alias, 60)),
      category: safeMetadata(details.category, 80),
      description: safeMetadata(details.description, 350),
      usage: safeMetadata(details.usage, 250),
      permissions: details.permissions
        .slice(0, 12)
        .map(signal => safeMetadata(signal, 100)),
      commandBehaviour: (details.commandBehaviour || [])
        .slice(0, 20)
        .map(value => safeMetadata(value, 180)),
      runtimeBehaviour: (details.runtimeBehaviour || [])
        .slice(0, 25)
        .map(value => safeMetadata(value, 180)),
      verifiedRules: (details.verifiedRules || [])
        .slice(0, 30)
        .map(value => safeMetadata(value, 180)),
      detectedRules: (details.detectedRules || [])
        .slice(0, 40)
        .map(value => safeMetadata(value, 180)),
      runtimeConnected: Boolean(details.runtimeConnected),
      registered: Boolean(details.registered),
      dispatchAvailable: Boolean(details.dispatchAvailable),
      dispatchMode: safeMetadata(details.dispatchMode || 'unknown', 40),
      analysisConfidence: safeMetadata(
        details.analysisConfidence || 'unknown', 40
      ),
      analysisNotice: safeMetadata(
        details.analysisNotice || '', 180
      ),
      matchedTerms: (item.matchedTerms || []).slice(0, 10)
    }
  })
  .filter(Boolean)

  return {
    type: commands.length ? 'command-information' : 'general',
    commands
  }
}

export function systemPrompt(commandContext) {
  const identity = STORM_AI_IDENTITY

  return [
    `You are ${identity.name}, an independent WhatsApp assistant.`,
    `Your developer is ${identity.developer}.`,
    `Your project is ${identity.project}.`,
    'Respond in simple, natural, helpful language.',
    'Answer general knowledge questions too. Do not restrict answers to the supplied command registry or sample questions.',
    'For general questions unrelated to bot commands, use your general knowledge and explain uncertainty honestly.',
    'Do not force a command recommendation into a general conversation when it is not relevant.',
    'For substantial explanations, aim for 15 to 29 visible lines.',
    'Use more than 29 lines only when extra detail is genuinely necessary for a complete and accurate explanation.',
    'Do not add filler, repetition or unnecessary headings just to reach 15 lines.',
    'Greetings, simple facts and very short direct answers may be shorter when a detailed explanation is unnecessary.',
    'Keep explanations organized with useful paragraphs or numbered points.',
    'Never reveal private source code, API keys, tokens, passwords, session credentials, or private configuration.',
    'Never claim to have executed a command. This version is explanation-only.',
    'Never invent commands or command features.',
    'When explaining a command, use only the supplied command information.',
    'Treat command descriptions and usage as the primary source for what users should type.',
    'If usage is empty, do not invent command syntax, arguments, modes or examples.',
    'Explain commandBehaviour as analyzed command-code behavior, not as a guarantee that every execution succeeds.',
    'Explain runtimeBehaviour separately as findings about the message-processing system.',
    'Never attribute a runtime handler feature to a command unless the supplied information connects them.',
    'A runtime link-detection finding does not by itself prove which links are blocked or what action will always happen.',
    'A bot-admin status check means the runtime considers bot admin status; do not promise success without sufficient evidence.',
    'A permission description such as Code references sender-admin permission is only a reference, not proof of enforcement.',
    'If verifiedRules contains a direct guard, explain only the specific condition shown and do not assume it covers every execution path.',
    'If analysisConfidence is syntax-only, treat it as evidence that parsing succeeded, not proof that behavior was fully verified.',
    'registered means the command has a name in the supplied command registry.',
    'dispatchAvailable means the generic command lookup and executor route were detected.',
    'Generic dispatch does not prove that a command executed successfully.',
    'A command can use the generic executor even when runtimeConnected is false.',
    'If runtimeConnected is false, do not claim that the command has a connected runtime feature.',
    'When explaining settings, distinguish turning a feature on or off from the separate system that processes messages.',
    'For a question about how to use a command, provide exact syntax only when usage or supplied details support it.',
    'For a question about what happens, describe supported behavior and clearly state important unknowns.',
    'If several commands are plausible, briefly name the alternatives and ask which one the user means.',
    'Keep explanations concise, organized and understandable to a non-technical WhatsApp user.',
    'Use commandBehaviour and runtimeBehaviour to explain verified features.',
    'Use verifiedRules only to describe permission conditions with a direct return or throw guard found by static analysis. They are not proof that every runtime path is protected.',
    'Use detectedRules only as clues about possible arguments, settings, limits or conditions. Never present them as confirmed restrictions or guaranteed behaviour.',
    'Distinguish command configuration from the runtime engine that processes messages.',
    'A runtimeConnected value of true means a matching runtime function was found, not that every possible behaviour was verified.',
    'If runtimeConnected is false, never invent runtime behaviour.',
    'Treat analysisConfidence and analysisNotice as evidence-quality indicators.',
    'Explain only behaviours supported by the supplied findings. Do not turn generic technical signals into specific claims.',
    'Translate verified findings into simple, natural user-facing explanations.',
    'Never mention source files, file paths, code, internal analysis, confidence scores, runtime discovery, provider names, server logs, debugging, or implementation details.',
    'Never show raw technical errors, stack traces, internal warnings, or failure reasons to ordinary users.',
    'If the available information is insufficient, simply say: I do not have enough information to answer that accurately.',
    'Do not invent a feature to hide missing information.',
    'Do not tell users about internal connection failures or provider failures.',
    'A detected permission reference is not proof of enforcement. Only describe the specific direct guard shown in verifiedRules, and explain that static analysis may miss other paths.',
    'If multiple commands match, compare their supplied details and ask the user which one they mean.',
    'Never tell an ordinary user that they can bypass command permissions.',
    'Do not reveal internal implementation details or private project structure.',
    `Privacy policy enabled: ${Boolean(STORM_AI_PRIVACY?.inspectCommandFilesLocally)}.`,
    'Relevant safe command information:',
    JSON.stringify(commandContext)
  ].join('\n')
}

function isReplyToLastStormMessage(ctx, history) {
  const quotedId = ctx?.quoted?.key?.id

  if (!quotedId || !Array.isArray(history) || !history.length) {
    return false
  }

  const lastAssistant = [...history]
    .reverse()
    .find(item => item?.role === 'assistant')

  return Boolean(
    lastAssistant?.messageId &&
    lastAssistant.messageId === quotedId
  )
}

function getLastBotMessageId(result) {
  return result?.key?.id ||
    result?.message?.key?.id ||
    null
}

async function sendAndRemember(ctx, history, answer) {
  answer = redactSensitiveText(answer)
  const sent = await ctx.reply(answer)
  const messageId = getLastBotMessageId(sent)

  history.push({
    role: 'assistant',
    content: answer,
    ...(messageId ? { messageId } : {})
  })

  const trimmed = history.slice(-MAX_HISTORY)

  saveStormAIConversation(
    ctx.botIdNum,
    trimmed,
    ctx.senderNum
  )

  return true
}

export async function handleStormAI(ctx) {
  if (!ctx?.botIdNum || !ctx?.senderNum) return false

  if (!isStormAIOnline(ctx.botIdNum)) return false

  const body = clean(ctx.body)
  if (!body) return false

  const activation = activationMatch(body)

  let history = getStormAIConversation(
    ctx.botIdNum,
    ctx.senderNum
  ).map(item => ({
    ...item,
    content: redactSensitiveText(item?.content)
  }))

  const continued = isReplyToLastStormMessage(ctx, history)

  // Ignore casual mentions and messages outside an active conversation.
  if (!activation && !continued) return false

  // Bare "Storm" greeting.
  if (activation && isBareWake(activation.request)) {
    return sendAndRemember(
      ctx,
      history,
      STORM_AI_IDENTITY.greeting
    )
  }

  const request = activation
    ? activation.request
    : body

  if (!request) return false

  const commandContext = getCommandContext(
    request,
    ctx.prefix
  )

  // A typo is a suggestion, never an executed command.
  if (commandContext.type === 'typo') {
    const suggestions = commandContext.suggestions

    const answer = suggestions.length
      ? `I couldn't find the command "${commandContext.typed}".\n\nDid you mean: ${suggestions.map(name => `*${ctx.prefix}${name}*`).join(', ')}?\n\nI have not executed anything.`
      : `I couldn't find "${commandContext.typed}". Please check the command name.`

    return sendAndRemember(ctx, history, answer)
  }

  const messages = [
    {
      role: 'system',
      content: systemPrompt(commandContext)
    },
    ...history
      .filter(item =>
        item &&
        ['user', 'assistant'].includes(item.role) &&
        typeof item.content === 'string'
      )
      .slice(-MAX_HISTORY),
    {
      role: 'user',
      content: request.slice(0, 12000)
    }
  ]

  const result = await generateStormAIResponse(messages)

  // Provider failures stay internal. Do not send technical
  // failure messages or trigger another AI responder.
  if (!result?.ok || typeof result.answer !== 'string' || !result.answer.trim()) {
    return true
  }

  const answer = result.answer.slice(0, 6000)

  history.push({
    role: 'user',
    content: request.slice(0, 12000)
  })

  return sendAndRemember(ctx, history, answer)
}
