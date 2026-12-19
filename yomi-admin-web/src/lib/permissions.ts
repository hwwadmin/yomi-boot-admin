import type { MenuView } from '@/api/types'
import type { AppRouteNode, MenuIconName, SidebarSection } from '@/routes/route-meta'

/** 不依赖菜单权限即可访问的路径 */
export const IMPLICIT_PATHS = ['/dashboard', '/403']

export interface MenuNode {
  path: string
  titleKey: string
  icon?: MenuIconName
  section?: SidebarSection
  children?: MenuNode[]
}

export interface MenuSection {
  key: SidebarSection
  items: MenuNode[]
}

const SIDEBAR_SECTION_ORDER: readonly SidebarSection[] = ['main', 'system', 'audit', 'settings']

export interface BreadcrumbItem {
  path: string
  titleKey: string
  linkable: boolean
}

/** 判断路径是否被菜单路径覆盖 */
export function covers(pathname: string, uiPath: string): boolean {
  if (!pathname || !uiPath) return false
  if (pathname === uiPath) return true
  const prefix = uiPath.endsWith('/') ? uiPath : `${uiPath}/`
  return pathname.startsWith(prefix)
}

/** 拼接父路径与子路由路径，绝对路径原样返回 */
export function resolvePath(parentPath: string, path: string): string {
  if (path.startsWith('/')) return path
  if (!parentPath) return `/${path}`
  return `${parentPath.replace(/\/$/, '')}/${path}`
}

/** 目录分组路由的路径集合 */
export function buildGroupRoutePaths(
  routes: readonly AppRouteNode[],
  parentPath = '',
  paths = new Set<string>(),
): Set<string> {
  for (const route of routes) {
    const fullPath = resolvePath(parentPath, route.path)
    if (route.children?.length) {
      paths.add(fullPath)
      buildGroupRoutePaths(route.children, fullPath, paths)
    }
  }
  return paths
}

/** 后端菜单过滤掉目录分组节点，只保留叶子页面路径 */
export function buildMenuPaths(menus: readonly MenuView[], groupPaths: Set<string>): string[] {
  return menus.map((menu) => menu.uiPath).filter((path) => !groupPaths.has(path))
}

/** 当前路径是否在可见菜单范围内 */
export function canAccess(
  pathname: string,
  menuPaths: readonly string[],
  implicitPaths: readonly string[] = IMPLICIT_PATHS,
): boolean {
  if (implicitPaths.some((path) => covers(pathname, path))) return true
  return menuPaths.some((path) => covers(pathname, path))
}

/** 递归过滤路由树生成侧栏菜单 */
export function buildMenu(
  routes: readonly AppRouteNode[],
  parentPath: string,
  access: (pathname: string) => boolean,
): MenuNode[] {
  const nodes: MenuNode[] = []
  for (const route of routes) {
    if (!route.meta?.titleKey || route.meta.hidden) continue
    const fullPath = resolvePath(parentPath, route.path)

    if (route.children?.length) {
      const children = buildMenu(route.children, fullPath, access)
      if (!children.length) continue
      nodes.push({
        path: fullPath,
        titleKey: route.meta.titleKey,
        icon: route.meta.icon,
        children,
      })
      continue
    }

    if (!access(fullPath)) continue
    nodes.push({
      path: fullPath,
      titleKey: route.meta.titleKey,
      icon: route.meta.icon,
      section: route.meta.section,
    })
  }
  return nodes
}

/** 根据当前路径生成面包屑链路 */
export function findBreadcrumb(
  routes: readonly AppRouteNode[],
  pathname: string,
  parentPath = '',
): BreadcrumbItem[] {
  for (const route of routes) {
    if (!route.meta?.titleKey || route.meta.hidden) {
      if (route.children?.length) {
        const fullPath = resolvePath(parentPath, route.path)
        const nested = findBreadcrumb(route.children, pathname, fullPath)
        if (nested.length) return nested
      }
      continue
    }

    const fullPath = resolvePath(parentPath, route.path)
    const item: BreadcrumbItem = {
      path: fullPath,
      titleKey: route.meta.titleKey,
      linkable: !route.children?.length,
    }

    if (route.children?.length) {
      const nested = findBreadcrumb(route.children, pathname, fullPath)
      if (nested.length) return [item, ...nested]
      if (fullPath === pathname) return [item]
      continue
    }

    if (fullPath === pathname) return [item]
  }
  return []
}

/** 展开菜单树中的所有叶子页面 */
export function flattenMenuLeaves(menus: readonly MenuNode[]): MenuNode[] {
  const leaves: MenuNode[] = []
  for (const menu of menus) {
    if (menu.children?.length) leaves.push(...flattenMenuLeaves(menu.children))
    else leaves.push(menu)
  }
  return leaves
}

/** 把菜单叶子按侧栏分区归组，忽略中间目录层级 */
export function groupMenuSections(menus: readonly MenuNode[]): MenuSection[] {
  const leaves = flattenMenuLeaves(menus)
  return SIDEBAR_SECTION_ORDER.map((key) => ({
    key,
    items: leaves.filter((item) => item.section === key),
  })).filter((section) => section.items.length > 0)
}

/** 按路径查找路由标题键，包含隐藏路由 */
export function findRouteTitleKey(
  routes: readonly AppRouteNode[],
  pathname: string,
  parentPath = '',
): string | undefined {
  for (const route of routes) {
    const fullPath = resolvePath(parentPath, route.path)
    if (!route.children?.length && route.meta?.titleKey && fullPath === pathname) {
      return route.meta.titleKey
    }
    if (route.children?.length) {
      const nested = findRouteTitleKey(route.children, pathname, fullPath)
      if (nested) return nested
    }
  }
  return undefined
}
