import { readFileSync } from 'node:fs'
import { posix, relative, resolve } from 'node:path'
import ts from 'typescript'

const root = resolve(import.meta.dirname, '../src')
const config = ts.readConfigFile(resolve(root, '../tsconfig.app.json'), ts.sys.readFile)
if (config.error) throw new Error(config.error.messageText)
const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, resolve(root, '..'))
const cache = ts.createModuleResolutionCache(
  root,
  ts.sys.useCaseSensitiveFileNames ? (s) => s : (s) => s.toLowerCase(),
  options,
)

// 本层可引用自身。权限上下文和路由元数据独立分类，避免为复用它们开放整个 app / routes。
const allowed = {
  main: ['App', 'i18n', 'lib', 'stores', 'styles', 'mocks'],
  App: ['app', 'routes'],
  app: ['api', 'admin', 'ui', 'i18n', 'lib', 'stores', 'permissions'],
  permissions: ['api', 'lib', 'route-meta', 'stores'],
  'route-meta': ['lib'],
  routes: [
    'app',
    'permissions',
    'route-meta',
    'layouts',
    'admin',
    'ui',
    'features',
    'lib',
    'stores',
  ],
  layouts: [
    'permissions',
    'route-meta',
    'admin',
    'ui',
    'features',
    'hooks',
    'i18n',
    'lib',
    'stores',
    'api',
    'assets',
  ],
  features: ['permissions', 'admin', 'ui', 'api', 'assets', 'hooks', 'i18n', 'lib', 'stores'],
  admin: ['permissions', 'ui', 'api', 'hooks', 'i18n', 'lib', 'stores', 'assets'],
  ui: ['lib', 'assets'],
  hooks: ['api', 'admin', 'lib', 'stores', 'i18n'],
  lib: ['api'],
  stores: ['lib', 'api'],
  i18n: ['api'],
  mocks: ['api', 'lib'],
  api: [],
}

function layer(file) {
  if (file.startsWith('components/ui/')) return 'ui'
  if (file.startsWith('components/admin/')) return 'admin'
  if (file === 'app/permissions') return 'permissions'
  if (file === 'routes/route-meta') return 'route-meta'
  return file.split('/')[0]
}

function modulePath(file) {
  return file.replaceAll('\\', '/').replace(/\.(?:[cm]?[jt]sx?)$/, '')
}

function localTarget(file, specifier) {
  const name = specifier.split('?')[0]
  const result = ts.resolveModuleName(
    name,
    resolve(root, file),
    options,
    ts.sys,
    cache,
  ).resolvedModule
  if (result?.isExternalLibraryImport) return
  if (result) return modulePath(relative(root, result.resolvedFileName))
  // 资源文件和未建好的模块也按引用位置检查。
  if (name.startsWith('@/')) return modulePath(posix.normalize(name.slice(2)))
  if (name.startsWith('/src/')) return modulePath(posix.normalize(name.slice(5)))
  if (name.startsWith('.')) return modulePath(posix.join(posix.dirname(file), name))
}

function violation(from, to) {
  const source = layer(from)
  const target = layer(to)
  if (/\.(test|spec)$/.test(to)) return '生产代码禁止引用测试文件'
  if (source !== target && !allowed[source].includes(target)) {
    return source + ' 不能引用 ' + target + '，允许依赖 ' + allowed[source].join(', ')
  }
  if (target === 'features' && from !== 'routes/router') {
    const [, name, ...rest] = to.split('/')
    if (source === 'features' && from.split('/')[1] === name) return
    if (!name || (rest.length && rest.join('/') !== 'index')) {
      return '跨业务模块请通过 features/<模块>/index.ts 导出，仅 router 可直接装配页面'
    }
  }
  if (target === 'mocks' && source === 'main' && to !== 'mocks/browser') {
    return '入口只允许加载 mocks/browser'
  }
  if (to === 'lib/http' && source === 'features' && !from.endsWith('/api')) {
    return '请在本业务的 api.ts 封装 HTTP 请求'
  }
}

export function inspect(file, code, edges = new Map()) {
  const from = modulePath(file)
  if (file.startsWith('test/') || /\.(test|spec)$/.test(from)) return []
  if (!Object.hasOwn(allowed, layer(from))) return [file + ' 未归入前端架构层']
  const src = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true)
  const errors = []
  function check(node) {
    const pos = src.getLineAndCharacterOfPosition(node.getStart(src))
    const location = file + ':' + (pos.line + 1) + ':' + (pos.character + 1)
    if (!ts.isStringLiteralLike(node)) {
      errors.push(location + ' 动态导入须使用可静态检查的字面量')
      return
    }
    const to = localTarget(file, node.text)
    if (to === undefined) return
    const reason = violation(from, to)
    if (reason) errors.push(location + ' → ' + node.text + ' — ' + reason)
    if (from.startsWith('features/') && to.startsWith('features/')) {
      const source = from.split('/')[1]
      const target = to.split('/')[1]
      if (source !== target) {
        if (!edges.has(source)) edges.set(source, new Map())
        edges.get(source).set(target, location)
      }
    }
  }
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      if (node.moduleSpecifier) check(node.moduleSpecifier)
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      check(node.argument.literal)
    } else if (ts.isExternalModuleReference(node)) {
      check(node.expression)
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        node.expression.getText(src) === 'require')
    ) {
      if (node.arguments.length) check(node.arguments[0])
    }
    ts.forEachChild(node, visit)
  }
  visit(src)
  return errors
}

// 即使各自只经 index.ts 访问，也不允许两个业务模块经过第三个模块形成环。
export function featureCycles(edges) {
  const done = new Set()
  const stack = []
  const errors = []
  function visit(name) {
    if (done.has(name)) return
    stack.push(name)
    for (const [target, location] of edges.get(name) ?? []) {
      const start = stack.indexOf(target)
      if (start >= 0) {
        const cycle = [...stack.slice(start), target].join(' → ')
        errors.push(location + ' 业务模块循环依赖 ' + cycle + '，将共享能力下沉或在上层组合')
      } else visit(target)
    }
    stack.pop()
    done.add(name)
  }
  for (const name of edges.keys()) visit(name)
  return errors
}

if (import.meta.main) {
  const files = ts.sys.readDirectory(root, [
    '.ts',
    '.tsx',
    '.mts',
    '.cts',
    '.js',
    '.jsx',
    '.mjs',
    '.cjs',
  ])
  if (!files.length) throw new Error('src 下没有可检查的文件')
  const edges = new Map()
  const errors = files.flatMap((file) =>
    inspect(relative(root, file).replaceAll('\\', '/'), readFileSync(file, 'utf8'), edges),
  )
  errors.push(...featureCycles(edges))
  if (errors.length) {
    console.error(errors.join('\n'))
    process.exitCode = 1
  } else {
    console.log('前端架构检查通过')
  }
}
