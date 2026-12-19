import { createHashRouter, Navigate, type RouteObject } from 'react-router'

import { RouteErrorPage } from '@/features/errors/RouteErrorPage'
import type { AppRouteNode } from '@/lib/route-types'
import { appRouteTree } from '@/routes/route-meta'

import { AuthGuard } from './guards'
import { RootLayout, RouteHydrateFallback } from './RootLayout'

type LazyRoute = NonNullable<RouteObject['lazy']>

const pageLoaders: Record<string, LazyRoute> = {
  dashboard: async () => {
    const module = await import('@/features/dashboard/DashboardPage')
    return { Component: module.DashboardPage }
  },
  'system-user': async () => {
    const module = await import('@/features/system-user/SystemUserPage')
    return { Component: module.SystemUserPage }
  },
  'system-role': async () => {
    const module = await import('@/features/rbac/role/SystemRolePage')
    return { Component: module.SystemRolePage }
  },
  'system-permission-group': async () => {
    const module = await import('@/features/rbac/permission-group/SystemPermissionGroupPage')
    return { Component: module.SystemPermissionGroupPage }
  },
  'system-permission': async () => {
    const module = await import('@/features/rbac/permission/SystemPermissionPage')
    return { Component: module.SystemPermissionPage }
  },
  'system-http-record': async () => {
    const module = await import('@/features/system-http-record/SystemHttpRecordPage')
    return { Component: module.SystemHttpRecordPage }
  },
  'system-audit-log': async () => {
    const module = await import('@/features/system-audit-log/SystemAuditLogPage')
    return { Component: module.SystemAuditLogPage }
  },
  'system-param': async () => {
    const module = await import('@/features/system-param/SystemParamPage')
    return { Component: module.SystemParamPage }
  },
}

interface LeafRoute {
  name: string
  path: string
}

function collectLeafRoutes(routes: readonly AppRouteNode[], parentPath = ''): LeafRoute[] {
  const leaves: LeafRoute[] = []
  for (const route of routes) {
    if (!route.meta?.titleKey && !route.children?.length) continue
    const fullPath = route.path.startsWith('/')
      ? route.path
      : `${parentPath.replace(/\/$/, '')}/${route.path}`
    if (route.children?.length) leaves.push(...collectLeafRoutes(route.children, fullPath))
    else if (route.name) leaves.push({ name: route.name, path: fullPath })
  }
  return leaves
}

function routePathOf(name: string): string {
  const path = appRouteTree.find((route) => route.name === name)?.path
  if (!path) throw new Error(`Missing route meta for ${name}`)
  return path
}

const protectedRoutes: RouteObject[] = collectLeafRoutes(
  appRouteTree.find((route) => route.path === '/')?.children ?? [],
).map(({ name, path }) => {
  const lazy = pageLoaders[name]
  if (!lazy) throw new Error(`Missing lazy loader for route ${name}`)
  return { path: path.replace(/^\//, ''), lazy }
})

const designRoute: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/design',
        lazy: async () => {
          const module = await import('@/features/design/DesignPage')
          return { Component: module.DesignPage }
        },
      },
    ]
  : []

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteErrorPage />,
    HydrateFallback: RouteHydrateFallback,
    children: [
      {
        path: routePathOf('login'),
        lazy: async () => {
          const module = await import('@/features/auth/LoginPage')
          return { Component: module.LoginPage }
        },
      },
      {
        path: '/',
        element: <AuthGuard />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          ...protectedRoutes,
        ],
      },
      {
        path: routePathOf('forbidden'),
        lazy: async () => {
          const module = await import('@/features/errors/ForbiddenPage')
          return { Component: module.ForbiddenPage }
        },
      },
      ...designRoute,
      {
        path: '*',
        lazy: async () => {
          const module = await import('@/features/errors/NotFoundPage')
          return { Component: module.NotFoundPage }
        },
      },
    ],
  },
]

export const router = createHashRouter(routes)
