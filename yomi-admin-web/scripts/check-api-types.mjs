import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const specFile = resolve(
  frontendRoot,
  '..',
  'yomi-admin-backend',
  'apps',
  'server',
  'api',
  'openapi.yaml',
)
const outputFile = resolve(frontendRoot, 'src', 'api', 'schema.d.ts')
const cliFile = resolve(frontendRoot, 'node_modules', 'openapi-typescript', 'bin', 'cli.js')

const generated = execFileSync(process.execPath, [cliFile, specFile], {
  encoding: 'utf8',
  maxBuffer: 20 * 1024 * 1024,
})
const current = readFileSync(outputFile, 'utf8')

if (generated !== current) {
  console.error('src/api/schema.d.ts 与 openapi.yaml 不一致，请运行 pnpm gen:api-types 重新生成。')
  process.exit(1)
}

console.log('OpenAPI 类型检查通过')
