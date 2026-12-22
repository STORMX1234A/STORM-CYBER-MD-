import { loadCommands } from './lib/loader.js'
import {
  refreshStormKnowledgeIndex,
  getStormCommandKnowledge
} from './whatsapp/commandAssistant.js'

await loadCommands()
await refreshStormKnowledgeIndex()

for (const name of ['tourl', 'url', 'mediafire2', 'antilink', 'antilink2']) {
  const info = getStormCommandKnowledge(name)

  console.log(`\n===== ${name} =====`)

  if (!info) {
    console.log('NOT FOUND IN INDEX')
    continue
  }

  for (const field of [
    'category',
    'description',
    'usage',
    'commandBehaviour',
    'runtimeBehaviour'
  ]) {
    console.log(`${field}:`, info[field] ?? '(empty)')
  }
}
