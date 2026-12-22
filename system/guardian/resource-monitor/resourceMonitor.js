import os from 'os'

const DEFAULT_MEMORY_WARNING = 85

export function getResourceSnapshot() {
  const memory = process.memoryUsage()
  const totalMemory = os.totalmem()
  const freeMemory = os.freemem()

  const systemMemoryUsed = totalMemory - freeMemory
  const systemMemoryPercent = totalMemory
    ? (systemMemoryUsed / totalMemory) * 100
    : 0

  return {
    timestamp: new Date().toISOString(),

    process: {
      rss: memory.rss,
      heapUsed: memory.heapUsed,
      heapTotal: memory.heapTotal,
      external: memory.external
    },

    system: {
      totalMemory,
      freeMemory,
      usedMemory: systemMemoryUsed,
      memoryPercent: Number(systemMemoryPercent.toFixed(2)),
      cpuLoad: os.loadavg()
    }
  }
}

export function checkResourceHealth(
  warningThreshold = DEFAULT_MEMORY_WARNING
) {
  if (
    !Number.isFinite(warningThreshold) ||
    warningThreshold < 1 ||
    warningThreshold > 100
  ) {
    throw new Error('[Resource Monitor] Invalid memory threshold.')
  }

  const snapshot = getResourceSnapshot()
  const warnings = []

  if (snapshot.system.memoryPercent >= warningThreshold) {
    warnings.push('HIGH_SYSTEM_MEMORY_USAGE')
  }

  if (
    snapshot.process.heapTotal > 0 &&
    snapshot.process.heapUsed / snapshot.process.heapTotal >= 0.9
  ) {
    warnings.push('HIGH_NODE_HEAP_USAGE')
  }

  return {
    healthy: warnings.length === 0,
    warnings,
    snapshot
  }
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return 'Unknown'

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let size = bytes
  let index = 0

  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index++
  }

  return `${size.toFixed(2)} ${units[index]}`
}
