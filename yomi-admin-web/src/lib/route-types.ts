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

export type SidebarSection = 'main' | 'system' | 'audit'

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
