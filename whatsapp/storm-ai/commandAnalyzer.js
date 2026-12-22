import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'acorn'

function readJS(file, max = 80000) {
  try {
    if (!file || !/\.m?js$/i.test(file)) return ''
    if (!fs.existsSync(file)) return ''
    return fs.readFileSync(file, 'utf8').slice(0, max)
  } catch {
    return ''
  }
}

function pascal(value) {
  return String(value || '')
    .replace(/[^a-z0-9]+/gi, ' ')
    .trim()
    .split(/\s+/)
    .map(x => x.charAt(0).toUpperCase() + x.slice(1))
    .join('')
}

function findRuntime(pluginName) {
  const handlerPath = path.join(process.cwd(), 'lib', 'handler.js')
  const handler = readJS(handlerPath)

  if (!handler) return { connected: false, source: '' }

  const expected = `handle${pascal(pluginName)}`
  const imports = /import\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g

  let match

  while ((match = imports.exec(handler))) {
    const names = match[1]
      .split(',')
      .map(x => x.trim().split(/\s+as\s+/)[0])
      .filter(Boolean)

    if (!names.includes(expected)) continue

    const runtimePath = path.resolve(
      path.dirname(handlerPath),
      match[2]
    )

    const source = readJS(runtimePath)

    const exported = new RegExp(
      `export\\s+(?:async\\s+)?function\\s+${expected}\\b`
    )

    const called = new RegExp(`\\b${expected}\\s*\\(`)

    if (source && exported.test(source) && called.test(handler)) {
      return { connected: true, source }
    }
  }

  return { connected: false, source: '' }
}


function findGenericDispatcher() {
  const handlerPath = path.join(process.cwd(), 'lib', 'handler.js')
  const handler = readJS(handlerPath)

  if (!handler) {
    return { available: false, mode: 'not-detected' }
  }

  const hasLookup = /\bgetCommand\s*\(\s*rawCmd\s*\)/.test(handler)
  const hasExecutor =
    /\b(?:async\s+)?function\s+executeCommand\s*\(/.test(handler) ||
    /\b(?:const|let|var)\s+executeCommand\s*=/.test(handler)
  const hasDispatch =
    /\bexecuteCommand\s*\(\s*plugin\s*,\s*sock\s*,\s*ctx\s*\)/.test(handler)

  const available = hasLookup && hasExecutor && hasDispatch

  return {
    available,
    mode: available ? 'generic-executor' : 'not-detected'
  }
}

function addUnique(list, value, max = 40) {
  if (
    typeof value === 'string' &&
    value.trim() &&
    !list.includes(value.trim()) &&
    list.length < max
  ) {
    list.push(value.trim())
  }
}

function parseJS(source, kind = 'module') {
  const code = String(source || '').trim()
  if (!code) return null

  try {
    if (kind === 'module') {
      return parse(code, {
        ecmaVersion: 'latest',
        sourceType: 'module',
        allowHashBang: true
      })
    }

    try {
      return parse(`(${code})`, {
        ecmaVersion: 'latest',
        sourceType: 'script'
      })
    } catch {
      return parse(`({${code}})`, {
        ecmaVersion: 'latest',
        sourceType: 'script'
      })
    }
  } catch {
    return null
  }
}

function walk(node, visit) {
  if (!node || typeof node !== 'object') return

  if (typeof node.type === 'string') {
    visit(node)
  }

  for (const key of Object.keys(node)) {
    if (key === 'parent') continue

    const value = node[key]

    if (Array.isArray(value)) {
      for (const child of value) {
        if (child && typeof child.type === 'string') {
          walk(child, visit)
        }
      }
    } else if (value && typeof value.type === 'string') {
      walk(value, visit)
    }
  }
}

function memberName(node) {
  if (!node) return ''

  if (node.type === 'Identifier') {
    return node.name
  }

  if (node.type === 'ThisExpression') {
    return 'this'
  }

  if (node.type === 'MemberExpression') {
    const left = memberName(node.object)
    const right = node.computed
      ? staticValue(node.property)
      : node.property?.name

    return left && right != null
      ? `${left}.${right}`
      : left
  }

  return ''
}

function staticValue(node) {
  if (!node) return null

  if (node.type === 'Literal') {
    return node.value
  }

  if (
    node.type === 'TemplateLiteral' &&
    node.expressions.length === 0
  ) {
    return node.quasis.map(q => q.value.cooked || '').join('')
  }

  return null
}

function propertyName(property) {
  if (!property || property.type !== 'Property') return ''

  return property.computed
    ? String(staticValue(property.key) ?? '')
    : String(property.key?.name ?? property.key?.value ?? '')
}

function objectProperties(node) {
  if (!node || node.type !== 'ObjectExpression') return []
  return node.properties.filter(p => p.type === 'Property')
}

function hasProperty(node, name) {
  return objectProperties(node).some(
    property => propertyName(property) === name
  )
}

function containsNode(node, type) {
  let found = false

  walk(node, child => {
    if (child.type === type) found = true
  })

  return found
}


function buildBindings(tree) {
  const bindings = new Map()

  function add(name, value) {
    if (!name || !value) return
    if (!bindings.has(name)) bindings.set(name, [])
    const list = bindings.get(name)
    if (!list.includes(value) && list.length < 8) {
      list.push(value)
    }
  }

  walk(tree, node => {
    if (node.type === 'VariableDeclarator' &&
        node.id?.type === 'Identifier') {
      add(node.id.name, node.init)
    }

    if (node.type === 'AssignmentExpression' &&
        node.left?.type === 'Identifier') {
      add(node.left.name, node.right)
    }
  })

  return bindings
}

function expandNodeText(node, source, bindings, seen = new Set()) {
  if (!node) return ''

  const parts = [source.slice(node.start, node.end)]

  walk(node, child => {
    if (child.type !== 'Identifier') return

    const name = child.name
    if (seen.has(name)) return

    const values = bindings.get(name) || []
    const nextSeen = new Set(seen)
    nextSeen.add(name)

    for (const value of values) {
      parts.push(expandNodeText(value, source, bindings, nextSeen))
    }
  })

  return parts.join('\n')
}

function getPropertyValue(node, name) {
  return objectProperties(node)
    .find(property => propertyName(property) === name)
    ?.value || null
}


function hasParticipantMentionLoop(tree, mentionsName) {
  let found = false

  walk(tree, node => {
    if (node.type !== 'ForOfStatement') return
    if (
      node.right?.type !== 'Identifier' ||
      node.right.name !== 'participants'
    ) return

    let loopVariable = ''

    if (node.left?.type === 'Identifier') {
      loopVariable = node.left.name
    } else if (
      node.left?.type === 'VariableDeclaration' &&
      node.left.declarations?.[0]?.id?.type === 'Identifier'
    ) {
      loopVariable = node.left.declarations[0].id.name
    }

    if (!loopVariable) return

    walk(node.body, child => {
      if (child.type !== 'CallExpression') return
      if (memberName(child.callee) !== `${mentionsName}.push`) return

      const argument = child.arguments?.[0]

      if (
        argument?.type === 'MemberExpression' &&
        argument.object?.type === 'Identifier' &&
        argument.object.name === loopVariable &&
        !argument.computed &&
        argument.property?.name === 'id'
      ) {
        found = true
      }
    })
  })

  return found
}


function invertPermissionFormula(formula) {
  if (!formula) return null

  if (formula.type === 'not') return formula.value

  if (formula.type === 'role') {
    return { type: 'not', value: formula }
  }

  if (formula.type === 'and' || formula.type === 'or') {
    return {
      type: formula.type === 'and' ? 'or' : 'and',
      items: formula.items.map(invertPermissionFormula)
    }
  }

  return null
}

function permissionFormula(node, source, bindings, seen = new Set()) {
  if (!node) return null

  const roles = {
    isDevOwner: 'developer-owner identity',
    isSubBotOwner: 'connected sub-bot owner identity',
    isOwner: 'bot-owner identity',
    isSenderAdmin: 'sender group-admin status',
    isGroupAdmin: 'sender group-admin status',
    isAdmin: 'sender group-admin status',
    isBotAdmin: 'bot group-admin status',
    isSudo: 'saved sudo authorization',
    hasSudo: 'sudo authorization'
  }

  if (node.type === 'MemberExpression' && !node.computed) {
    const label = roles[node.property?.name]
    if (label) return { type: 'role', label }
  }

  if (node.type === 'Identifier') {
    const directRole = roles[node.name]
    if (directRole) return { type: 'role', label: directRole }

    if (!seen.has(node.name)) {
      const values = bindings.get(node.name) || []

      if (values.length === 1) {
        const nextSeen = new Set(seen)
        nextSeen.add(node.name)

        return permissionFormula(
          values[0], source, bindings, nextSeen
        )
      }
    }

    return null
  }

  if (
    node.type === 'BinaryExpression' &&
    ['===', '==', '!==', '!='].includes(node.operator)
  ) {
    let expression = null
    let booleanValue = null

    if (
      node.right?.type === 'Literal' &&
      typeof node.right.value === 'boolean'
    ) {
      expression = node.left
      booleanValue = node.right.value
    } else if (
      node.left?.type === 'Literal' &&
      typeof node.left.value === 'boolean'
    ) {
      expression = node.right
      booleanValue = node.left.value
    }

    if (expression && booleanValue !== null) {
      const result = permissionFormula(
        expression, source, bindings, seen
      )
      if (!result) return null

      const equality =
        node.operator === '===' || node.operator === '=='

      return equality === booleanValue
        ? result
        : invertPermissionFormula(result)
    }
  }

  if (node.type === 'LogicalExpression') {
    const left = permissionFormula(
      node.left, source, bindings, seen
    )
    const right = permissionFormula(
      node.right, source, bindings, seen
    )

    if (!left || !right) return null

    return {
      type: node.operator === '&&' ? 'and' : 'or',
      items: [left, right]
    }
  }

  if (node.type === 'UnaryExpression' && node.operator === '!') {
    const inner = permissionFormula(
      node.argument, source, bindings, seen
    )
    return inner ? invertPermissionFormula(inner) : null
  }

  return null
}

function renderPermissionFormula(formula) {
  if (!formula) return ''

  if (formula.type === 'role') return formula.label

  if (formula.type === 'not') {
    return `NOT (${renderPermissionFormula(formula.value)})`
  }

  if (formula.type === 'and' || formula.type === 'or') {
    const separator = formula.type === 'and'
      ? ' AND '
      : ' OR '

    return '(' + formula.items
      .map(renderPermissionFormula)
      .join(separator) + ')'
  }

  return ''
}

function inspectTrees(sources) {
  const trees = []

  for (const item of sources) {
    const tree = parseJS(item.source, item.kind)

    if (tree) {
      trees.push({
        tree,
        source: item.source,
        label: item.label
      })
    }
  }

  return trees
}

function extractASTFindings(trees, plugin) {
  const behaviour = []
  const rules = []
  const verifiedRules = []

  const calls = []
  const conditions = []
  const allSource = trees.map(x => x.source).join('\n')

  const addBehaviour = value => addUnique(behaviour, value)
  const addRule = value => addUnique(rules, value, 60)
  const addVerifiedRule = value => addUnique(verifiedRules, value, 60)

  for (const entry of trees) {
    const bindings = buildBindings(entry.tree)

    walk(entry.tree, node => {
      if (node.type === 'CallExpression') {
        calls.push({
          name: memberName(node.callee),
          args: node.arguments || [],
          node,
          source: entry.source,
          bindings,
          tree: entry.tree
        })
      }

      if (node.type === 'IfStatement') {
        conditions.push({
          node,
          source: entry.source,
          bindings
        })
      }
    })
  }

  // Actual API operations.

  for (const call of calls) {
    const name = call.name
    const args = call.args

    if (/\.groupParticipantsUpdate$/.test(name)) {
      const action = staticValue(args[2])

      if (action === 'remove') {
        addBehaviour('Can remove a selected group participant.')
      } else if (action === 'promote') {
        addBehaviour('Can promote a selected participant to group admin.')
      } else if (action === 'demote') {
        addBehaviour('Can remove a participant’s group-admin role.')
      } else if (action === 'add') {
        addBehaviour('Can attempt to add participants to a group.')
      } else {
        addBehaviour('Uses the group participant-management operation.')
      }
    }

    if (/\.groupSettingUpdate$/.test(name)) {
      const setting = staticValue(args[1])

      if (setting === 'announcement') {
        addBehaviour(
          'Changes the group so only admins can send messages.'
        )
      } else if (setting === 'not_announcement') {
        addBehaviour(
          'Changes the group so all participants can send messages.'
        )
      } else if (setting === 'locked') {
        addBehaviour(
          'Restricts who can change group information.'
        )
      } else if (setting === 'unlocked') {
        addBehaviour(
          'Allows participants to change group information.'
        )
      } else {
        addBehaviour('Can change group settings.')
      }
    }

    if (/\.groupMetadata$/.test(name)) {
      addBehaviour('Retrieves group information and participant details.')
    }

    if (/\.sendMessage$/.test(name)) {
      addBehaviour('Sends a WhatsApp message or message action.')

      const payload = args[1]

      if (hasProperty(payload, 'react')) {
        addBehaviour('Can react to a message.')
      }

      if (hasProperty(payload, 'delete')) {
        addBehaviour('Can request message deletion.')
      }

      const mentionsValue = getPropertyValue(payload, 'mentions')

      if (mentionsValue) {
        const isCollectedList =
          mentionsValue.type === 'Identifier' &&
          hasParticipantMentionLoop(
            call.tree,
            mentionsValue.name
          )

        if (isCollectedList) {
          addBehaviour(
            'Sends a message tagging a collected participant list.'
          )
        } else {
          addBehaviour(
            'Can send a message mentioning a selected target or supplied mention list.'
          )
        }
      }
    }

    if (
      /readFileSync|readFile|readJson|JSON\.parse/.test(name)
    ) {
      addBehaviour('Reads saved data or configuration.')
    }

    if (
      /writeFileSync|writeFile|writeJson/.test(name)
    ) {
      addBehaviour('Writes saved data or configuration.')
    }

    if (/clearConfigCache/.test(name)) {
      addBehaviour('Refreshes cached configuration after a change.')
    }

    if (/\.groupInviteCode$/.test(name)) {
      addBehaviour('Can retrieve a group invitation link.')
    }

    if (/\.groupRevokeInvite$/.test(name)) {
      addBehaviour('Can reset a group invitation link.')
    }

    if (/\.groupUpdateSubject$/.test(name)) {
      addBehaviour('Can change the group name.')
    }

    if (/\.groupUpdateDescription$/.test(name)) {
      addBehaviour('Can change the group description.')
    }

    if (/\.updateProfileName$/.test(name)) {
      addBehaviour('Can change the WhatsApp profile name.')
    }

    if (/\.updateProfileStatus$/.test(name)) {
      addBehaviour('Can change the WhatsApp profile status.')
    }

    if (/\.readMessages$|\.sendReadReceipt$/.test(name)) {
      addBehaviour('Contains an explicit message-read or read-receipt operation.')
    }
  }

  // Group restrictions.

  if (
    /\bm\.isGroup\b|\bctx\.isGroup\b/.test(allSource) ||
    /endsWith\s*\(\s*['"]@g\.us['"]\s*\)/.test(allSource)
  ) {
    addBehaviour('Checks whether the command is being used in a group.')
  }

  // Permission-related conditions.
  for (const condition of conditions) {
    const node = condition.node
    const conditionText = condition.source.slice(
      node.test.start,
      node.test.end
    )

    // Keep target-specific restrictions separate from general access.
    if (
      /\bisTargetAdmin\b|\btargetParticipant\b/.test(conditionText)
    ) continue

    const formula = permissionFormula(
      node.test,
      condition.source,
      condition.bindings
    )

    if (!formula) continue

    // Only a direct return/throw in this branch establishes an exit guard.
    const consequentStatements =
      node.consequent?.type === 'BlockStatement'
        ? node.consequent.body
        : [node.consequent]

    const hasDirectExit = consequentStatements.some(statement =>
      statement?.type === 'ReturnStatement' ||
      statement?.type === 'ThrowStatement'
    )

    const accessFormula = hasDirectExit
      ? invertPermissionFormula(formula)
      : formula

    if (!accessFormula) continue

    const description = hasDirectExit
      ? `Access is allowed when: ${renderPermissionFormula(accessFormula)}.`
      : `A permission-related condition checks: ${renderPermissionFormula(formula)}.`

    if (hasDirectExit) {
      addVerifiedRule(description)
      addBehaviour('Contains a direct access-control exit check.')
    } else {
      addRule(description)
    }
  }

  // Extra restrictions involving selected targets.

  if (
    /\bisTargetAdmin\b/.test(allSource) &&
    /\bisOwner\b/.test(allSource)
  ) {
    addRule(
      'Contains an additional owner-related check for actions involving an admin target.'
    )
  }

  // Arguments and input sources.

  if (/\bargs\s*\[\s*0\s*\]/.test(allSource)) {
    addRule('Uses the first command argument.')
  }

  if (/\bargs\.join\s*\(/.test(allSource)) {
    addRule('Can combine command arguments into message text.')
  }

  if (/\bmentionedJid\b/.test(allSource)) {
    addRule('Can use mentioned participants as input.')
  }

  if (/\bm\.quoted\b|\bquoted\.sender\b/.test(allSource)) {
    addRule('Can use a replied-to message or its sender as input.')
  }

  if (/\bparticipants\b/.test(allSource)) {
    addRule('Uses group participant information.')
  }

  if (/\bprocess\.uptime\s*\(/.test(allSource)) {
    addBehaviour('Can report the bot process uptime.')
  }

  if (/\bprocess\.memoryUsage\s*\(/.test(allSource)) {
    addBehaviour('Can report process memory usage.')
  }

  if (/\bDate\.now\s*\(/.test(allSource)) {
    addBehaviour('Uses the current time for timing or measurement.')
  }

  // Prefix/configuration behavior.

  if (
    /prefix_/i.test(allSource) &&
    /writeFileSync|writeFile/.test(allSource)
  ) {
    addBehaviour('Writes a per-bot prefix configuration file.')
    addRule('The prefix configuration is stored separately for a bot account.')
  }

  if (/\bclearConfigCache\s*\(/.test(allSource)) {
    addRule('Refreshes the configuration cache after updating a setting.')
  }

  // Numeric constants with meaningful names.

  const limitPattern =
    /(?:const|let|var)\s+([A-Z][A-Z0-9_]*(?:LIMIT|THRESHOLD|COUNT|WINDOW|TIMEOUT|DURATION|DELAY|MAX|MIN|WARN|WARNING)[A-Z0-9_]*)\s*=\s*(\d+(?:\.\d+)?)/g

  let match

  while ((match = limitPattern.exec(allSource))) {
    const label = match[1]
      .toLowerCase()
      .replace(/_/g, ' ')

    addRule(`Detected numeric setting: ${label} = ${match[2]}.`)
  }

  // Command-specific metadata is used only as supporting evidence.

  if (plugin?.groupOnly === true) {
    addRule('The command registry marks this command as group-only.')
  }

  return {
    behaviour,
    rules,
    verifiedRules,
    callCount: calls.length,
    parsedTreeCount: trees.length
  }
}

function fallbackFindings(commandSource, plugin) {
  const code = String(commandSource || '')
  const behaviour = []
  const rules = []

  const add = (list, value) => addUnique(list, value)

  if (plugin?.groupOnly === true || /\bm\.isGroup\b/.test(code)) {
    add(behaviour, 'Contains a possible group-chat restriction.')
  }

  if (/sendMessage\s*\(/.test(code)) {
    add(behaviour, 'Contains message-sending operations.')
  }

  if (/groupParticipantsUpdate/.test(code)) {
    add(behaviour, 'Contains group participant-management operations.')
  }

  if (/groupSettingUpdate/.test(code)) {
    add(behaviour, 'Contains group-setting operations.')
  }

  if (/readFileSync|JSON\.parse/.test(code)) {
    add(behaviour, 'Contains saved-data reading operations.')
  }

  if (/writeFileSync|writeJson/.test(code)) {
    add(behaviour, 'Contains saved-data writing operations.')
  }

  if (/isOwner|isAdmin|isSudo|isDevOwner/.test(code)) {
    add(rules, 'Permission-related references were detected but not fully analyzed.')
  }

  return { behaviour, rules }
}

export function analyzeStormCommand({
  plugin,
  commandSource,
  executorSource = ''
}) {
  const runtime = findRuntime(plugin?.name)

  const sources = [
    {
      source: String(commandSource || ''),
      kind: 'module',
      label: 'command'
    },
    {
      source: String(executorSource || ''),
      kind: 'expression',
      label: 'executor'
    }
  ]

  if (runtime.connected) {
    sources.push({
      source: runtime.source,
      kind: 'module',
      label: 'runtime'
    })
  }

  const trees = inspectTrees(sources)
  const parsedAll = trees.length === sources.filter(
    item => item.source.trim()
  ).length

  const ast = extractASTFindings(trees, plugin)

  const fallback = parsedAll
    ? { behaviour: [], rules: [] }
    : fallbackFindings(commandSource, plugin)

  const commandBehaviour = [
    ...ast.behaviour,
    ...fallback.behaviour
  ]

  const verifiedRules = [...(ast.verifiedRules || [])]
  const detectedRules = [
    ...ast.rules,
    ...fallback.rules
  ]

  const runtimeBehaviour = []

  if (runtime.connected) {
    if (/containsLink|urlPattern|domainPattern/.test(runtime.source)) {
      addUnique(runtimeBehaviour, 'Contains link-detection logic.')
    }

    if (/groupMetadata|groupMeta/.test(runtime.source)) {
      addUnique(runtimeBehaviour, 'Uses group information.')
    }

    if (/isBotAdmin/.test(runtime.source)) {
      addUnique(runtimeBehaviour, 'Checks bot administrator status.')
    }

    if (/groupParticipantsUpdate/.test(runtime.source)) {
      addUnique(runtimeBehaviour, 'Uses group participant-management operations.')
    }

    if (/groupSettingUpdate/.test(runtime.source)) {
      addUnique(runtimeBehaviour, 'Uses group-setting operations.')
    }

    if (/warnCount|warningsFile|warnsFile|warning/i.test(runtime.source)) {
      addUnique(runtimeBehaviour, 'Contains warning-tracking logic.')
    }

    if (/setTimeout|setInterval|scheduleAutoAction/.test(runtime.source)) {
      addUnique(runtimeBehaviour, 'Contains delayed or scheduled logic.')
    }

    if (/deleteMessage|deleteLinkMessage/.test(runtime.source)) {
      addUnique(runtimeBehaviour, 'Contains message-deletion logic.')
    }
  }

  const syntaxParsed = parsedAll && trees.length > 0

  const dispatcher = findGenericDispatcher()

  const result = {
    commandBehaviour,
    runtimeBehaviour,
    verifiedRules,
    detectedRules,
    runtimeConnected: runtime.connected,
    registered: Boolean(plugin?.name),
    dispatchAvailable: dispatcher.available,
    dispatchMode: dispatcher.mode,
    syntaxParsed,
    analysisConfidence: syntaxParsed ? 'syntax-only' : 'partial',
    analysisNotice: syntaxParsed
      ? 'Source syntax parsed successfully. Command behavior may still be incomplete.'
      : 'Some source could not be fully parsed. Findings may be incomplete.'
  }

  runtime.source = ''

  return result
}
