import {
  CircleUserRound,
  Gauge,
  Grid3x3,
  KeyRound,
  Lock,
  NotebookText,
  ScrollText,
  Settings,
  UserRound,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

import type { MenuIconName } from '@/routes/route-meta'

export const menuIcons: Record<MenuIconName, LucideIcon> = {
  Odometer: Gauge,
  User: UserRound,
  Avatar: CircleUserRound,
  Key: KeyRound,
  Grid: Grid3x3,
  Tickets: ScrollText,
  Lock,
  Setting: Settings,
  Tools: Wrench,
  Notebook: NotebookText,
}

export function resolveMenuIcon(name?: MenuIconName): LucideIcon | undefined {
  return name ? menuIcons[name] : undefined
}
