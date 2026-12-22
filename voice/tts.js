const GROQ_TTS_URL =
  'https://api.groq.com/openai/v1/audio/speech'

const GROQ_TTS_MODEL = 'canopylabs/orpheus-v1-english'

const VOICES = {
  female: 'hannah',
  male: 'troy'
}

export async function generateSpeech(text, voiceType = 'female') {
  const apiKey = process.env.GROQ_API_KEY

  if (!apiKey) {
    throw new Error('GROQ_API_KEY is missing')
  }

  const input = String(text || '').trim()

  if (!input) {
    throw new Error('No text provided for speech')
  }

  if (input.length > 200) {
    throw new Error('Speech segment exceeds 200 characters')
  }

  const voice = VOICES[voiceType] || VOICES.female

  const response = await fetch(GROQ_TTS_URL, {
    method: 'POST',

    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },

    body: JSON.stringify({
      model: GROQ_TTS_MODEL,
      input,
      voice,
      response_format: 'wav'
    }),

    signal: AbortSignal.timeout(60000)
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    throw new Error(
      `Groq speech error ${response.status}: ${errorText.slice(0, 300)}`
    )
  }

  return Buffer.from(await response.arrayBuffer())
}
