import fs from 'fs/promises'
import path from 'path'

const AUDIT_ROOT = path.resolve('system/guardian/audit-guard/logs')

function normalizeBot(botNumber) {
  return String(botNumber || '').replace(/\D/g, '')
}

export async function recordAuditEvent(
  botNumber,
  event,
  details = {}
) {
  const botId = normalizeBot(botNumber)

  if (!botId) {
    throw new Error('[Audit Guard] Bot number is required.')
  }

  const safeEvent = String(event || '').trim()

  if (!safeEvent || safeEvent.length > 100) {
    throw new Error('[Audit Guard] Invalid event name.')
  }

  const entry = {
    timestamp: new Date().toISOString(),
    botNumber: botId,
    event: safeEvent,
    actor: String(details.actor || 'system').slice(0, 40),
    result: String(details.result || 'recorded').slice(0, 40)
  }

  await fs.mkdir(AUDIT_ROOT, { recursive: true })

  const file = path.join(AUDIT_ROOT, `${botId}.jsonl`)

  await fs.appendFile(
    file,
    JSON.stringify(entry) + '\n',
    'utf8'
  )

  return entry
}

export async function getAuditEvents(botNumber, limit = 50) {
  const botId = normalizeBot(botNumber)

  if (!botId) return []

  const file = path.join(AUDIT_ROOT, `${botId}.jsonl`)

  try {
    const content = await fs.readFile(file, 'utf8')
    const lines = content.split('\n').filter(Boolean)

    return lines
      .slice(-Math.max(1, Math.min(500, Number(limit) || 50)))
      .map(line => JSON.parse(line))
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

export async function clearAuditEvents(botNumber) {
  const botId = normalizeBot(botNumber)

  if (!botId) return false

  const file = path.join(AUDIT_ROOT, `${botId}.jsonl`)

  try {
    await fs.unlink(file)
    return true
  } catch (error) {
    if (error.code === 'ENOENT') return false
    throw error
  }
}
