import { redactSensitiveText } from './sanitize.js'

const PROVIDERS = [
  {
    name: 'Groq',
    key: 'GROQ_API_KEY',
    model: 'GROQ_MODEL',
    defaultModel: 'openai/gpt-oss-20b',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions'
  },
  {
    name: 'OpenRouter',
    key: 'OPENROUTER_API_KEY',
    model: 'OPENROUTER_MODEL',
    defaultModel: 'openai/gpt-oss-20b',
    endpoint: 'https://openrouter.ai/api/v1/chat/completions'
  },
  {
    name: 'Gemini',
    key: 'GEMINI_API_KEY',
    model: 'GEMINI_MODEL',
    defaultModel: 'gemini-2.5-flash',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/'
  }
]

const TIMEOUT_MS = 25000
const MAX_MESSAGES = 14
const MAX_MESSAGE_LENGTH = 12000

function cleanMessages(messages) {
  if (!Array.isArray(messages)) return []

  return messages
    .slice(-MAX_MESSAGES)
    .filter(item =>
      item &&
      ['system', 'user', 'assistant'].includes(item.role) &&
      typeof item.content === 'string'
    )
    .map(item => ({
      role: item.role,
      content: redactSensitiveText(
        item.content
          .slice(0, MAX_MESSAGE_LENGTH)
          .replace(/\u0000/g, '')
      )
    }))
}

async function readJson(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

async function callOpenAICompatible(provider, apiKey, model, messages) {
  const response = await fetch(provider.endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(provider.name === 'OpenRouter'
        ? { 'X-Title': 'STORM CYBER MD - STORM AI' }
        : {})
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_completion_tokens: 1200
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })

  const data = await readJson(response)

  if (!response.ok) {
    throw new Error(`HTTP_${response.status}`)
  }

  const answer = data?.choices?.[0]?.message?.content

  if (typeof answer !== 'string' || !answer.trim()) {
    throw new Error('EMPTY_RESPONSE')
  }

  return answer.trim()
}

async function callGemini(apiKey, model, messages) {
  const contents = messages
    .filter(item => item.role !== 'system')
    .map(item => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }]
    }))

  const systemInstruction = messages
    .filter(item => item.role === 'system')
    .map(item => item.content)
    .join('\n\n')

  const response = await fetch(
    `${PROVIDERS[2].endpoint}${encodeURIComponent(model)}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        ...(systemInstruction
          ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
          : {}),
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1200
        }
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS)
    }
  )

  const data = await readJson(response)

  if (!response.ok) {
    throw new Error(`HTTP_${response.status}`)
  }

  const answer = data?.candidates?.[0]?.content?.parts
    ?.map(part => part.text || '')
    .join('')
    .trim()

  if (!answer) {
    throw new Error('EMPTY_RESPONSE')
  }

  return answer
}

export function getAvailableStormProviders() {
  return PROVIDERS.map(provider => ({
    name: provider.name,
    configured: Boolean(process.env[provider.key]),
    model: process.env[provider.model] || provider.defaultModel
  }))
}

export async function generateStormAIResponse(messages) {
  const safeMessages = cleanMessages(messages)

  if (!safeMessages.length) {
    return {
      ok: false,
      error: 'NO_MESSAGES'
    }
  }

  const failures = []

  for (const provider of PROVIDERS) {
    // Keys are read only at request time. Never return or log them.
    const apiKey = process.env[provider.key]

    if (!apiKey) {
      failures.push(`${provider.name}:NOT_CONFIGURED`)
      continue
    }

    const model = process.env[provider.model] || provider.defaultModel

    try {
      const answer = provider.name === 'Gemini'
        ? await callGemini(apiKey, model, safeMessages)
        : await callOpenAICompatible(
            provider,
            apiKey,
            model,
            safeMessages
          )

      return {
        ok: true,
        provider: provider.name,
        answer
      }
    } catch (error) {
      // Do not expose raw provider errors or request details.
      const reason = error?.message === 'EMPTY_RESPONSE'
        ? 'EMPTY_RESPONSE'
        : error?.message?.startsWith('HTTP_')
          ? error.message
          : 'REQUEST_FAILED'

      failures.push(`${provider.name}:${reason}`)
    }
  }

  return {
    ok: false,
    error: 'ALL_PROVIDERS_FAILED',
    failures
  }
}
