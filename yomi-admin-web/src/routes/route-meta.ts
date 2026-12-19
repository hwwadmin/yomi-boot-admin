export type MenuIconName =
  | 'Odometer'
  | 'User'
  | 'Avatar'
  | 'Key'
  | 'Grid'
  | 'Tickets'
  | 'Lock'
  | 'Setting'
  | 'Tools'
  | 'Notebook'

export type SidebarSection = 'main' | 'system' | 'audit' | 'settings'

export interface AppRouteMeta {
  titleKey: string
  icon?: MenuIconName
  hidden?: boolean
  section?: SidebarSection
}

export interface AppRouteNode {
  path: string
  name?: string
  meta?: AppRouteMeta
  children?: AppRouteNode[]
}

/** 静态路由元数据；后端菜单只过滤可见性，不决定页面是否存在 */
export const appRouteTree: AppRouteNode[] = [
  {
    path: '/',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        meta: { titleKey: 'menu.dashboard', icon: 'Odometer', section: 'main' },
      },
      {
        path: 'system',
        name: 'system',
        meta: { titleKey: 'menu.system', icon: 'Tools' },
        children: [
          {
            path: '/system/user',
            name: 'system-user',
            meta: { titleKey: 'menu.systemUser', icon: 'User', section: 'system' },
          },
          {
            path: '/system/rbac',
            name: 'system-rbac',
            meta: { titleKey: 'menu.systemRbac', icon: 'Lock' },
            children: [
              {
                path: '/system/role',
                name: 'system-role',
                meta: { titleKey: 'menu.systemRole', icon: 'Avatar', section: 'system' },
              },
              {
                path: '/system/permission-group',
                name: 'system-permission-group',
                meta: { titleKey: 'menu.systemPermissionGroup', icon: 'Grid', section: 'system' },
              },
              {
                path: '/system/permission',
                name: 'system-permission',
                meta: { titleKey: 'menu.systemPermission', icon: 'Key', section: 'system' },
              },
            ],
          },
          {
            path: '/system/http-record',
            name: 'system-http-record',
            meta: { titleKey: 'menu.systemHttpRecord', icon: 'Tickets', section: 'audit' },
          },
          {
            path: '/system/audit-log',
            name: 'system-audit-log',
            meta: { titleKey: 'menu.systemAuditLog', icon: 'Notebook', section: 'audit' },
          },
          {
            path: '/system/param',
            name: 'system-param',
            meta: { titleKey: 'menu.systemParam', icon: 'Setting', section: 'settings' },
          },
        ],
      },
    ],
  },
  {
    path: '/login',
    name: 'login',
    meta: { titleKey: 'menu.login', hidden: true },
  },
  {
    path: '/403',
    name: 'forbidden',
    meta: { titleKey: 'menu.forbidden', hidden: true },
  },
  {
    path: '/404',
    name: 'not-found',
    meta: { titleKey: 'menu.notFound', hidden: true },
  },
]
