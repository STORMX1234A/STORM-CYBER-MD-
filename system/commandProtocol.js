import fs from 'fs'
import crypto from 'crypto'

import {
  getCommandFiles,
  reloadCommands,
  getCommandMap
} from '../lib/loader.js'

import { refreshStormKnowledgeIndex } from '../whatsapp/commandAssistant.js'

let started = false
let timer = null
let busy = false
let lastSnapshot = ''
let pendingSnapshot = null

function createSnapshot() {
  const hash = crypto.createHash('sha256')

  for (const file of getCommandFiles()) {
    hash.update(file)
    hash.update(fs.readFileSync(file))
  }

  return hash.digest('hex')
}

export function startCommandProtocol() {
  if (started) {
    console.log('[CommandProtocol] Watcher is already running.')
    return
  }

  started = true
  pendingSnapshot = null

  // If startup had zero commands, force the watcher to retry.
  lastSnapshot =
    getCommandMap().size === 0 && getCommandFiles().length > 0
      ? ''
      : createSnapshot()

  console.log('\n========== STORM COMMAND PROTOCOL ==========')
  console.log('[CommandProtocol] Automatic command watching enabled.')
  console.log('[CommandProtocol] Watching: commands/')
  console.log('[CommandProtocol] Checks every 2.5 seconds.')
  console.log('[CommandProtocol] New, edited and deleted files are detected.')
  console.log('=============================================\n')

  timer = setInterval(async () => {
    if (busy) return

    busy = true

    try {
      const currentSnapshot = createSnapshot()

      if (currentSnapshot === lastSnapshot) {
        pendingSnapshot = null
        return
      }

      // Wait for the file contents to remain stable.
      if (pendingSnapshot !== currentSnapshot) {
        pendingSnapshot = currentSnapshot
        return
      }

      console.log('\n[CommandProtocol] Command update detected.')
      console.log('[CommandProtocol] Reloading command registry...')

      try {
        const loaded = await reloadCommands()

        // Refresh STORM AI's index after the registry reload.
        try {
          const indexed = await refreshStormKnowledgeIndex()
          console.log(`[StormAI] Command knowledge refreshed: ${indexed} commands indexed.`)
        } catch {
          console.error('[StormAI] Command knowledge refresh failed.')
        }

        // Record the snapshot only after successful reload.
        lastSnapshot = createSnapshot()
        pendingSnapshot = null

        console.log(
          `[CommandProtocol] Update successful: ${loaded} primary commands; ${getCommandMap().size} names and aliases active.`
        )
      } catch (error) {
        // Keep lastSnapshot unchanged so the same update is retried.
        pendingSnapshot = null
        console.error('[CommandProtocol] UPDATE FAILED.')
        console.error(`[CommandProtocol] ${error.message}`)
        console.error(
          `[CommandProtocol] Previous registry preserved: ${getCommandMap().size} names.`
        )
        console.error('[CommandProtocol] The watcher will retry.')
      }
    } catch (error) {
      pendingSnapshot = null
      console.error('[CommandProtocol] Watcher error:', error.message || error)
    } finally {
      busy = false
    }
  }, 2500)

  timer.unref?.()
}

export function stopCommandProtocol() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }

  started = false
  pendingSnapshot = null
  console.log('[CommandProtocol] Watcher stopped.')
}
