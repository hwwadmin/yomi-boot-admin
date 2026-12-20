import { describe, expect, it } from 'vitest'

import {
  buildGroupRoutePaths,
  buildMenu,
  buildMenuPaths,
  canAccess,
  covers,
  findBreadcrumb,
  findRouteTitleKey,
  flattenMenuLeaves,
  groupMenuSections,
  resolvePath,
} from '@/lib/permissions'
import { appRouteTree } from '@/routes/route-meta'

describe('permissions helpers', () => {
  it('resolves nested and absolute paths', () => {
    expect(resolvePath('', 'system')).toBe('/system')
    expect(resolvePath('/', 'dashboard')).toBe('/dashboard')
    expect(resolvePath('/system', '/system/user')).toBe('/system/user')
    expect(resolvePath('/system/', 'role')).toBe('/system/role')
  })

  it('covers exact paths and descendants', () => {
    expect(covers('/system/user', '/system/user')).toBe(true)
    expect(covers('/system/user/detail', '/system/user')).toBe(true)
    expect(covers('/system/username', '/system/user')).toBe(false)
    expect(covers('/dashboard', '')).toBe(false)
  })

  it('filters directory groups from backend menu paths', () => {
    const groupPaths = buildGroupRoutePaths(appRouteTree)
    expect(groupPaths.has('/system')).toBe(true)
    expect(groupPaths.has('/audit')).toBe(true)
    const menuPaths = buildMenuPaths(
      [
        { code: 'a', name: 'A', uiPath: '/system' },
        { code: 'b', name: 'B', uiPath: '/system/role' },
      ],
      groupPaths,
    )
    expect(menuPaths).toEqual(['/system/role'])
  })

  it('allows implicit pages and granted menu paths', () => {
    expect(canAccess('/dashboard', [])).toBe(true)
    expect(canAccess('/dashboard/child', [])).toBe(true)
    expect(canAccess('/403', [])).toBe(true)
    expect(canAccess('/system/user', ['/system/user'])).toBe(true)
    expect(canAccess('/system/role', ['/system/user'])).toBe(false)
  })

  it('builds menu tree by filtering leaves and keeping visible groups', () => {
    const rootChildren = appRouteTree.find((route) => route.path === '/')?.children ?? []
    const menus = buildMenu(rootChildren, '', (path) => path === '/system/user')
    expect(menus).toHaveLength(1)
    expect(menus[0]?.path).toBe('/system')
    expect(menus[0]?.children).toHaveLength(1)
    expect(menus[0]?.children?.[0]?.path).toBe('/system/user')
    expect(flattenMenuLeaves(menus).map((item) => item.path)).toEqual(['/system/user'])
  })

  it('flattens nested directory groups into sidebar sections', () => {
    const rootChildren = appRouteTree.find((route) => route.path === '/')?.children ?? []
    const menus = buildMenu(rootChildren, '', () => true)
    const sections = groupMenuSections(menus)
    expect(sections.map((section) => section.key)).toEqual(['main', 'system', 'audit'])
    expect(sections.map((section) => section.items.map((item) => item.path))).toEqual([
      ['/dashboard'],
      [
        '/system/user',
        '/system/role',
        '/system/permission-group',
        '/system/permission',
        '/system/param',
      ],
      ['/system/http-record', '/system/audit-log'],
    ])
  })

  it('builds breadcrumb trail for nested pages', () => {
    const trail = findBreadcrumb(appRouteTree, '/system/role')
    expect(trail.map((item) => item.titleKey)).toEqual(['menu.system', 'menu.systemRole'])
    expect(trail.map((item) => item.linkable)).toEqual([false, true])
    const auditTrail = findBreadcrumb(appRouteTree, '/system/http-record')
    expect(auditTrail.map((item) => item.titleKey)).toEqual([
      'menu.systemAudit',
      'menu.systemHttpRecord',
    ])
    expect(findBreadcrumb(appRouteTree, '/unknown')).toEqual([])
  })

  it('finds title keys for hidden routes', () => {
    expect(findRouteTitleKey(appRouteTree, '/login')).toBe('menu.login')
    expect(findRouteTitleKey(appRouteTree, '/system/permission')).toBe('menu.systemPermission')
    expect(findRouteTitleKey(appRouteTree, '/system')).toBeUndefined()
    expect(findRouteTitleKey(appRouteTree, '/missing')).toBeUndefined()
  })
})
