import { CalendarDays } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import logoMarkUrl from '@/assets/logo-mark.png'
import { useAuthStore } from '@/stores/auth'

function greetingKeyForHour(hour: number) {
  if (hour < 6) return 'dashboard.greeting.dawn'
  if (hour < 12) return 'dashboard.greeting.morning'
  if (hour < 14) return 'dashboard.greeting.noon'
  if (hour < 18) return 'dashboard.greeting.afternoon'
  return 'dashboard.greeting.evening'
}

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const userInfo = useAuthStore((state) => state.userInfo)

  const greeting = t(greetingKeyForHour(new Date().getHours()))
  const displayName = userInfo?.nickname || t('dashboard.adminFallback')
  const dateText = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full' }).format(new Date())

  return (
    <div className="relative flex min-h-full items-center justify-center overflow-hidden bg-linear-to-br from-surface via-bg to-primary-soft/70 px-6 py-10 md:px-12 lg:px-20">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <span className="absolute top-1/2 right-0 size-128 -translate-y-1/2 rounded-full bg-primary-soft/90 blur-3xl" />
        <span className="absolute top-0 right-1/4 size-96 rounded-full bg-info-soft/80 blur-3xl" />
        <span className="absolute -bottom-24 left-1/3 size-96 rounded-full bg-accent-soft/50 blur-3xl" />
        <span className="absolute top-1/2 right-24 size-96 -translate-y-1/2 rounded-full border border-primary/10" />
        <span className="absolute top-1/2 right-8 size-128 -translate-y-1/2 rounded-full border border-primary/5" />
      </div>

      <div className="relative z-10 flex w-full max-w-6xl flex-col items-center justify-between gap-10 py-4 lg:flex-row lg:gap-12">
        <div className="max-w-xl text-center lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-4 py-2 text-xs font-medium text-fg-muted shadow-xs backdrop-blur">
            <CalendarDays className="size-3.5 text-primary-text" aria-hidden="true" />
            {dateText}
          </span>
          <h1 className="mt-6 text-4xl leading-tight font-semibold tracking-tight text-fg md:text-5xl">
            {t('dashboard.greetingLine', { greeting, name: displayName })}
          </h1>
          <p className="mt-4 text-base text-fg-muted md:text-lg">{t('dashboard.welcomeBack')}</p>
        </div>

        <div className="relative flex shrink-0 items-center justify-center">
          <img
            src={logoMarkUrl}
            alt={t('dashboard.welcomeAlt')}
            className="h-auto w-56 max-w-full select-none md:w-64 lg:w-72"
            draggable={false}
          />
        </div>
      </div>
    </div>
  )
}
