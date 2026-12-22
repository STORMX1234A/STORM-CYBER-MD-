import { loadCommands } from './lib/loader.js'
import {
  refreshStormKnowledgeIndex,
  searchStormCommandsByIntent
} from './whatsapp/commandAssistant.js'

const questions = [
  'I want to upload a video and get a link',
  'Can I download a video using a URL?',
  'How do I enable link protection in my group?',
  'How can I check whether anti-link is enabled?',
  'Which command can remove someone who keeps posting links?'
]

try {
  console.log('\n=== STORM AI OFFLINE SEARCH TEST ===\n')

  await loadCommands()

  const indexed = await refreshStormKnowledgeIndex()
  console.log(`\nKnowledge index: ${indexed} commands\n`)

  for (const [i, question] of questions.entries()) {
    console.log(`\n${i + 1}. ${question}`)
    console.log('--------------------------------')

    const results = searchStormCommandsByIntent(question, 8)

    if (!results.length) {
      console.log('NO MATCHES')
      continue
    }

    for (const result of results) {
      console.log(
        `${result.name} | score: ${result.score.toFixed(2)} | matched: ${result.matchedTerms.join(', ')}`
      )
    }
  }

  console.log('\n=== TEST FINISHED ===')
  console.log('No WhatsApp commands were executed.')
} catch (error) {
  console.error('\nTEST FAILED:', error.message)
  process.exitCode = 1
}
