import { createContext, useContext, useMemo, type ReactNode } from 'react'

import type { IdentityView } from '@/api/types'

import {
  buildGroupRoutePaths,
  buildMenu,
  buildMenuPaths,
  canAccess,
  type MenuNode,
} from '@/lib/permissions'
import { appRouteTree } from '@/routes/route-meta'

import { useProfile } from './queries'

const rootChildren = appRouteTree.find((route) => route.path === '/')?.children ?? []
const groupRoutePaths = buildGroupRoutePaths(appRouteTree)

export interface PermissionModel {
  menus: MenuNode[]
  canAccess: (pathname: string) => boolean
  can: (required?: string | string[]) => boolean
}

const PermissionsContext = createContext<PermissionModel | null>(null)

/** 根据当前用户资料计算菜单与权限判定模型 */
export function usePermissionModel(userInfo: IdentityView | undefined): PermissionModel {
  return useMemo<PermissionModel>(() => {
    const menuPaths = buildMenuPaths(userInfo?.menus ?? [], groupRoutePaths)
    const access = (pathname: string) => canAccess(pathname, menuPaths)
    const menus = buildMenu(rootChildren, '', access)
    const permissions = userInfo?.permissions ?? []

    const can = (required?: string | string[]) => {
      if (!required) return true
      const list = Array.isArray(required) ? required : [required]
      return permissions.includes('*') || list.some((code) => permissions.includes(code))
    }

    return { menus, canAccess: access, can }
  }, [userInfo])
}

/** 当前用户的菜单与权限判定模型，整个应用只计算一次 */
export function PermissionsProvider({ children }: { children: ReactNode }) {
  const userInfo = useProfile().data
  const value = usePermissionModel(userInfo)
  return <PermissionsContext.Provider value={value}>{children}</PermissionsContext.Provider>
}

export function usePermissions(): PermissionModel {
  const context = useContext(PermissionsContext)
  if (!context) throw new Error('usePermissions must be used within PermissionsProvider')
  return context
}
