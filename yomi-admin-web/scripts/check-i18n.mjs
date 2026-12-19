import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const srcRoot = resolve(frontendRoot, 'src')
const localesRoot = resolve(srcRoot, 'i18n/locales')
const localeCodes = ['zh-CN', 'en-US']
const baseLocale = 'zh-CN'
const SKIP_PATHS = ['i18n', 'mocks', 'api/schema.d.ts', 'api/errorCodes.ts']

const CJK = /[\u4e00-\u9fa5]/
const issues = []

function walkFiles(dir, extensions, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name)
    if (entry.isDirectory()) {
      walkFiles(fullPath, extensions, files)
      continue
    }
    if (extensions.some((extension) => entry.name.endsWith(extension))) {
      files.push(fullPath)
    }
  }
  return files
}

function flattenKeys(value, prefix = '') {
  const keys = []
  for (const [key, child] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (child !== null && typeof child === 'object' && !Array.isArray(child)) {
      keys.push(...flattenKeys(child, path))
      continue
    }
    keys.push(path)
  }
  return keys
}

/** locale 文件在消息树中的命名空间：system/user.json -> system.user */
function namespaceOf(file) {
  const path = file.replace(/\.json$/, '').replaceAll('\\', '/')
  return path.startsWith('system/') ? path.replace('/', '.') : path
}

function listLocaleFiles(locale) {
  const root = resolve(localesRoot, locale)
  return walkFiles(root, ['.json'])
    .map((file) => relative(root, file).replaceAll('\\', '/'))
    .sort()
}

function checkLocaleParity() {
  const baseFiles = listLocaleFiles(baseLocale)

  for (const locale of localeCodes) {
    if (locale === baseLocale) continue
    const files = listLocaleFiles(locale)
    const missingFiles = baseFiles.filter((file) => !files.includes(file))
    const extraFiles = files.filter((file) => !baseFiles.includes(file))

    if (missingFiles.length || extraFiles.length) {
      issues.push(
        `${locale} 语言包文件与 ${baseLocale} 不一致` +
          (missingFiles.length ? `；缺少：${missingFiles.join(', ')}` : '') +
          (extraFiles.length ? `；多余：${extraFiles.join(', ')}` : ''),
      )
    }
  }

  for (const file of baseFiles) {
    const base = JSON.parse(readFileSync(resolve(localesRoot, baseLocale, file), 'utf8'))
    const baseKeys = new Set(flattenKeys(base))

    for (const locale of localeCodes) {
      if (locale === baseLocale) continue
      let target
      try {
        target = JSON.parse(readFileSync(resolve(localesRoot, locale, file), 'utf8'))
      } catch {
        continue
      }
      const targetKeys = new Set(flattenKeys(target))
      const missing = [...baseKeys].filter((key) => !targetKeys.has(key))
      const extra = [...targetKeys].filter((key) => !baseKeys.has(key))

      if (missing.length) issues.push(`${locale}/${file} 缺少键：${missing.join(', ')}`)
      if (extra.length) issues.push(`${locale}/${file} 多余键：${extra.join(', ')}`)
    }
  }
}

function collectLocaleKeys() {
  const keys = new Set()
  for (const file of listLocaleFiles(baseLocale)) {
    const messages = JSON.parse(readFileSync(resolve(localesRoot, baseLocale, file), 'utf8'))
    const namespace = namespaceOf(file)
    for (const key of flattenKeys(messages)) keys.add(`${namespace}.${key}`)
  }
  return keys
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')
}

function isSkipped(file) {
  const relativePath = relative(srcRoot, file).replaceAll('\\', '/')
  if (
    relativePath.startsWith('test/') ||
    relativePath.endsWith('.test.ts') ||
    relativePath.endsWith('.test.tsx')
  ) {
    return true
  }
  return SKIP_PATHS.some(
    (prefix) => relativePath === prefix || relativePath.startsWith(`${prefix}/`),
  )
}

function lineOf(source, index) {
  return source.slice(0, index).split('\n').length
}

function checkSourceFiles() {
  const keys = collectLocaleKeys()
  const nonI18nStrings = new Set(['auth.login', 'auth.change_password', 'auth.reset_password'])
  const keyLikePattern =
    /['"`]((?:common|menu|auth|layout|dashboard|validation|errors|errorPage|system)\.[A-Za-z0-9_.]+)['"`]/g

  for (const file of walkFiles(srcRoot, ['.ts', '.tsx'])) {
    if (isSkipped(file)) continue
    const source = readFileSync(file, 'utf8')
    const stripped = stripComments(source)
    const relativePath = relative(frontendRoot, file)

    const cjkMatch = stripped.match(CJK)
    if (cjkMatch) {
      const index = stripped.indexOf(cjkMatch[0])
      issues.push(`${relativePath}:${lineOf(stripped, index)} 代码中仍有中文文案，请改用 i18n`)
    }

    for (const match of stripped.matchAll(keyLikePattern)) {
      const key = match[1]
      if (key.endsWith('.') || nonI18nStrings.has(key)) continue
      if (!keys.has(key)) {
        issues.push(`${relativePath}:${lineOf(stripped, match.index)} 未定义的语言键 ${key}`)
      }
    }
  }
}

checkLocaleParity()
checkSourceFiles()

if (issues.length) {
  console.error('i18n 检查未通过：')
  for (const issue of issues) console.error(`  - ${issue}`)
  process.exit(1)
}

console.log('i18n 检查通过')
