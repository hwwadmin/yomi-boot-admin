import { createHashRouter, Navigate, type RouteObject } from 'react-router'

import { RouteErrorPage } from '@/features/errors/RouteErrorPage'

import { AuthGuard } from './guards'
import { RootLayout, RouteHydrateFallback } from './RootLayout'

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
        path: '/login',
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
          {
            path: 'dashboard',
            lazy: async () => {
              const module = await import('@/features/dashboard/DashboardPage')
              return { Component: module.DashboardPage }
            },
          },
          {
            path: 'system/user',
            lazy: async () => {
              const module = await import('@/features/system-user/SystemUserPage')
              return { Component: module.SystemUserPage }
            },
          },
          {
            path: 'system/role',
            lazy: async () => {
              const module = await import('@/features/system-role/SystemRolePage')
              return { Component: module.SystemRolePage }
            },
          },
          {
            path: 'system/permission-group',
            lazy: async () => {
              const module =
                await import('@/features/system-permission-group/SystemPermissionGroupPage')
              return { Component: module.SystemPermissionGroupPage }
            },
          },
          {
            path: 'system/permission',
            lazy: async () => {
              const module = await import('@/features/system-permission/SystemPermissionPage')
              return { Component: module.SystemPermissionPage }
            },
          },
          {
            path: 'system/http-record',
            lazy: async () => {
              const module = await import('@/features/system-http-record/SystemHttpRecordPage')
              return { Component: module.SystemHttpRecordPage }
            },
          },
          {
            path: 'system/audit-log',
            lazy: async () => {
              const module = await import('@/features/system-audit-log/SystemAuditLogPage')
              return { Component: module.SystemAuditLogPage }
            },
          },
          {
            path: 'system/param',
            lazy: async () => {
              const module = await import('@/features/system-param/SystemParamPage')
              return { Component: module.SystemParamPage }
            },
          },
        ],
      },
      {
        path: '/403',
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
