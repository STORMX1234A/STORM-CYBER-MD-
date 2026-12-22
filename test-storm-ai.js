import { loadCommands } from './lib/loader.js';
import * as ai from './whatsapp/commandAssistant.js';

const questions = [
  'Explain what antilink does',
  'How do I stop people posting links?',
  'How do I upload an image and get a link?',
  'How do I download from a URL?',
  'Explain the dragonmode command'
];

await loadCommands();
await ai.refreshStormKnowledgeIndex();

console.log('\nREGISTERED COMMANDS:', ai.getStormCommandIndex().length);

for (const q of questions) {
  console.log('\nQUESTION:', q);
  console.log('EXACT:', ai.searchStormCommands(q, 5).map(x => x.name));
  console.log('INTENT:', ai.searchStormCommandsByIntent(q, 5));
}
