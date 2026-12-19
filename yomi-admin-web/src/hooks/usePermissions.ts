import { useMemo } from 'react'

import { buildGroupRoutePaths, buildMenu, buildMenuPaths, canAccess } from '@/lib/permissions'
import { appRouteTree } from '@/routes/route-meta'
import { useAuthStore } from '@/stores/auth'

const rootChildren = appRouteTree.find((route) => route.path === '/')?.children ?? []
const groupRoutePaths = buildGroupRoutePaths(appRouteTree)

/** 当前用户的菜单树与权限判定 */
export function usePermissions() {
  const userInfo = useAuthStore((state) => state.userInfo)
  const menusFromServer = userInfo?.menus

  return useMemo(() => {
    const menuPaths = buildMenuPaths(menusFromServer ?? [], groupRoutePaths)
    const access = (pathname: string) => canAccess(pathname, menuPaths)
    const menus = buildMenu(rootChildren, '', access)
    const permissions = userInfo?.permissions ?? []

    const can = (required?: string | string[]) => {
      if (!required) return true
      const list = Array.isArray(required) ? required : [required]
      return permissions.includes('*') || list.some((code) => permissions.includes(code))
    }

    return { menus, menuPaths, canAccess: access, can, userInfo }
  }, [menusFromServer, userInfo])
}
