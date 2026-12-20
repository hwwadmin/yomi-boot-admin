import { useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigation } from 'react-router'

import { CommandPalette } from '@/components/admin/command-palette'
import { FullPageLoading } from '@/components/admin/full-page-loading'
import { useAppStore } from '@/stores/app'
import { cn } from '@/lib/utils'

import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'

export function AdminLayout() {
  const location = useLocation()
  const navigation = useNavigation()
  const isDashboard = location.pathname === '/dashboard'
  const sidebarCollapsed = useAppStore((state) => state.sidebarCollapsed)
  const mobileNavOpen = useAppStore((state) => state.mobileNavOpen)
  const setMobileNavOpen = useAppStore((state) => state.setMobileNavOpen)
  const [commandOpen, setCommandOpen] = useState(false)

  useEffect(() => {
    function closeMobileNav() {
      setMobileNavOpen(false)
    }
    window.addEventListener('popstate', closeMobileNav)
    window.addEventListener('hashchange', closeMobileNav)
    return () => {
      window.removeEventListener('popstate', closeMobileNav)
      window.removeEventListener('hashchange', closeMobileNav)
    }
  }, [setMobileNavOpen])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <div className="flex h-full overflow-hidden bg-bg">
      <aside
        className={cn(
          'hidden h-full shrink-0 transition-all duration-200 md:block',
          sidebarCollapsed ? 'w-16' : 'w-60',
        )}
      >
        <Sidebar />
      </aside>

      {mobileNavOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            aria-hidden="true"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 shadow-dialog md:hidden">
            <Sidebar mobile onNavigate={() => setMobileNavOpen(false)} />
          </aside>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-bg">
        <header className="flex h-16 shrink-0 items-center border-b border-border bg-surface px-3 md:h-18.25 md:px-7.75">
          <Navbar onOpenCommandPalette={() => setCommandOpen(true)} />
        </header>
        <main
          className={cn(
            'min-h-0 flex-1 overflow-y-auto',
            !isDashboard && 'px-4 py-5 md:px-7.5 md:py-6.5',
          )}
        >
          {navigation.state === 'loading' ? <FullPageLoading /> : <Outlet />}
        </main>
      </div>

      {commandOpen && (
        <CommandPalette
          onClose={() => setCommandOpen(false)}
          onNavigate={() => setMobileNavOpen(false)}
        />
      )}
    </div>
  )
}
