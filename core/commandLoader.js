// ============================================
// STORM CYBER MD - COMMAND LOADER
// DEVELOPED BY STORM X
// ============================================

import {
  loadCommands as loadCommandFiles,
  getCommandMap
} from '../lib/loader.js'

import { startCommandProtocol } from '../system/commandProtocol.js'
import { refreshStormKnowledgeIndex } from '../whatsapp/commandAssistant.js'
import { C, R, Rd } from './terminal.js'

export async function loadCommands() {
  try {
    await loadCommandFiles()
  } catch (error) {
    console.error(
      Rd + '[Startup] Initial command loading failed: ' +
      error.message + R
    )
  }

  global.commands = getCommandMap()

  // Build STORM AI's private command knowledge index.
  try {
    const indexed = await refreshStormKnowledgeIndex()
    console.log(`[StormAI] Command knowledge ready: ${indexed} commands indexed.`)
  } catch {
    console.error('[StormAI] Command knowledge index could not be refreshed.')
  }

  console.log(
    C +
    `Loaded ${global.commands.size} WhatsApp command names and aliases` +
    R
  )

  if (global.commands.size === 0) {
    console.log(
      Rd + 'WARNING: 0 WhatsApp commands are active' + R
    )
  }

  // Start only one watcher after the initial loading attempt.
  startCommandProtocol()

  return global.commands
}
