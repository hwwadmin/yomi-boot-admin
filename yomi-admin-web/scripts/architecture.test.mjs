import assert from 'node:assert/strict'
import test from 'node:test'

import { featureCycles, inspect } from './check-architecture.mjs'

test('经公开入口间接成环也会被拦截', () => {
  const edges = new Map()
  for (const [source, target] of [
    ['one', 'two'],
    ['two', 'three'],
    ['three', 'one'],
  ]) {
    assert.deepEqual(featureCycles(edges), [])
    assert.deepEqual(
      inspect(
        'features/' + source + '/index.ts',
        "export * from '@/features/" + target + "'",
        edges,
      ),
      [],
    )
  }
  assert.match(featureCycles(edges)[0], /one → two → three → one/)
})

test('新业务可复用公共入口，路由可懒加载业务页面', () => {
  for (const [file, code] of [
    ['features/notice/Page.tsx', "import { listAllRoles } from '@/features/rbac'"],
    ['features/notice/Page.tsx', "import { get } from './api'"],
    ['features/notice/api.ts', "import { request } from '@/lib/http'"],
    ['routes/router.tsx', "const page = import('@/features/notice/Page')"],
    ['main.tsx', "const msw = import('@/mocks/browser')"],
    ['components/ui/button.tsx', "import { cn } from '@/lib/utils'"],
  ]) {
    assert.deepEqual(inspect(file, code), [])
  }
})

test('拦截别名、相对路径、类型、再导出、动态 import 以及跨域深层路径', () => {
  for (const [file, code] of [
    ['components/ui/a.tsx', "import { ListPage } from '@/components/admin/list-page'"],
    ['lib/a.ts', "export * from '../features/notice/api'"],
    ['components/admin/a.tsx', "import type { Model } from '@/features/notice'"],
    ['stores/a.ts', "type Model = import('@/features/rbac').Model"],
    ['features/notice/Page.tsx', "const api = import('../rbac/role/api')"],
    ['features/notice/Page.tsx', "export * from '@/features/rbac/permission/../role/api'"],
    ['features/notice/Page.tsx', "import { request } from '../../lib/http'"],
    ['features/notice/Page.tsx', "import '@/mocks/browser'"],
    ['features/notice/Page.tsx', "import './stub.test'"],
    ['features/notice/Page.tsx', 'const page = import(variable)'],
    ['hooks/x.ts', "const api = require('@/features/notice')"],
    ['api/x.ts', "import '@/routes/router'"],
  ]) {
    const errors = inspect(file, '\n' + code)
    assert.equal(errors.length, 1, file + ' ' + code)
    assert.ok(errors[0].startsWith(file + ':2:'), errors[0])
  }
  assert.equal(inspect('new-layer/x.ts', 'export const x = 1').length, 1)
})
