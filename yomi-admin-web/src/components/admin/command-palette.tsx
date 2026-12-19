import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { Languages, Search, SunMoon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { backdropClass } from '@/components/ui/styles'
import { usePermissions } from '@/hooks/usePermissions'
import { getLocale, setLocale } from '@/i18n'
import { flattenMenuLeaves } from '@/lib/permissions'
import { cn } from '@/lib/utils'
import { resolveMenuIcon } from '@/layouts/menu-icons'
import { useAppStore } from '@/stores/app'

interface CommandEntry {
  id: string
  group: 'pages' | 'actions'
  label: string
  hint?: string
  icon?: ReactNode
  run: () => void
}

export interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { menus } = usePermissions()
  const toggleTheme = useAppStore((state) => state.toggleTheme)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const entries = useMemo<CommandEntry[]>(() => {
    const pages: CommandEntry[] = flattenMenuLeaves(menus).map((leaf) => {
      const Icon = resolveMenuIcon(leaf.icon)
      return {
        id: `page:${leaf.path}`,
        group: 'pages',
        label: t(leaf.titleKey),
        hint: leaf.path,
        icon: Icon ? (
          <Icon className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />
        ) : undefined,
        run: () => navigate(leaf.path),
      }
    })
    const actions: CommandEntry[] = [
      {
        id: 'action:theme',
        group: 'actions',
        label: t('layout.commandPalette.toggleTheme'),
        icon: <SunMoon className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />,
        run: toggleTheme,
      },
      {
        id: 'action:language',
        group: 'actions',
        label: t('layout.commandPalette.toggleLanguage'),
        icon: <Languages className="size-4 shrink-0 text-fg-muted" aria-hidden="true" />,
        run: () => setLocale(getLocale() === 'zh-CN' ? 'en-US' : 'zh-CN'),
      },
    ]
    return [...pages, ...actions]
  }, [menus, navigate, t, toggleTheme])

  const normalized = query.trim().toLowerCase()
  const filtered = useMemo(
    () =>
      entries.filter((entry) => {
        if (!normalized) return true
        return (
          entry.label.toLowerCase().includes(normalized) ||
          (entry.hint ?? '').toLowerCase().includes(normalized)
        )
      }),
    [entries, normalized],
  )
  const pageEntries = filtered.filter((entry) => entry.group === 'pages')
  const actionEntries = filtered.filter((entry) => entry.group === 'actions')

  useEffect(() => {
    if (!open) return
    setQuery('')
    setActiveIndex(0)
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  function execute(entry: CommandEntry | undefined) {
    if (!entry) return
    onOpenChange(false)
    entry.run()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((index) => (filtered.length ? (index + 1) % filtered.length : 0))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) =>
        filtered.length ? (index - 1 + filtered.length) % filtered.length : 0,
      )
    } else if (event.key === 'Enter') {
      event.preventDefault()
      execute(filtered[activeIndex])
    }
  }

  function renderEntries(items: CommandEntry[], offset: number) {
    return items.map((entry, index) => {
      const itemIndex = offset + index
      const active = itemIndex === activeIndex
      return (
        <button
          key={entry.id}
          id={`command-option-${itemIndex}`}
          type="button"
          role="option"
          aria-selected={active}
          className={cn(
            'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm text-fg transition-colors',
            active && 'bg-surface-muted',
          )}
          onMouseEnter={() => setActiveIndex(itemIndex)}
          onClick={() => execute(entry)}
        >
          {entry.icon}
          <span className="min-w-0 flex-1 truncate">{entry.label}</span>
          {entry.hint && (
            <span className="ml-2 max-w-48 truncate font-mono text-xs text-fg-subtle">
              {entry.hint}
            </span>
          )}
        </button>
      )
    })
  }

  const activeEntry = filtered[activeIndex]

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className={backdropClass} />
        <DialogPrimitive.Viewport className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-24">
          <DialogPrimitive.Popup
            initialFocus={inputRef}
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-surface text-fg shadow-dialog transition duration-150 ease-out outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
          >
            <DialogPrimitive.Title className="sr-only">
              {t('layout.commandPalette.label')}
            </DialogPrimitive.Title>
            <div className="flex items-center gap-2.5 border-b border-border px-4">
              <Search className="size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={t('layout.commandPalette.placeholder')}
                role="combobox"
                aria-expanded="true"
                aria-controls="command-palette-list"
                aria-autocomplete="list"
                aria-activedescendant={activeEntry ? `command-option-${activeIndex}` : undefined}
                className="h-12 w-full bg-transparent text-sm text-fg outline-none placeholder:text-fg-subtle"
              />
              <kbd className="shrink-0 rounded border border-border bg-surface-muted px-1.5 py-0.5 font-sans text-xs text-fg-subtle">
                Esc
              </kbd>
            </div>
            <div
              id="command-palette-list"
              role="listbox"
              aria-label={t('layout.commandPalette.label')}
              className="max-h-80 overflow-y-auto p-1.5"
            >
              {filtered.length === 0 ? (
                <div className="px-3 py-8 text-center text-sm text-fg-muted">
                  {t('layout.commandPalette.empty')}
                </div>
              ) : (
                <>
                  {pageEntries.length > 0 && (
                    <div role="group" aria-label={t('layout.commandPalette.pages')}>
                      <div className="px-2.5 pt-2 pb-1 text-xs font-medium text-fg-subtle">
                        {t('layout.commandPalette.pages')}
                      </div>
                      {renderEntries(pageEntries, 0)}
                    </div>
                  )}
                  {actionEntries.length > 0 && (
                    <div role="group" aria-label={t('layout.commandPalette.actions')}>
                      <div className="px-2.5 pt-2 pb-1 text-xs font-medium text-fg-subtle">
                        {t('layout.commandPalette.actions')}
                      </div>
                      {renderEntries(actionEntries, pageEntries.length)}
                    </div>
                  )}
                </>
              )}
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Viewport>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
