import { CalendarDays } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import logoMarkUrl from '@/assets/logo-mark.png'
import { useProfile } from '@/features/auth'

import './dashboard.css'

function greetingKeyForHour(hour: number) {
  if (hour < 6) return 'dashboard.greeting.dawn'
  if (hour < 12) return 'dashboard.greeting.morning'
  if (hour < 14) return 'dashboard.greeting.noon'
  if (hour < 18) return 'dashboard.greeting.afternoon'
  return 'dashboard.greeting.evening'
}

export function DashboardPage() {
  const { t, i18n } = useTranslation()
  const userInfo = useProfile().data

  const greeting = t(greetingKeyForHour(new Date().getHours()))
  const displayName = userInfo?.nickname || t('dashboard.adminFallback')
  const dateText = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'full' }).format(new Date())

  return (
    <div className="welcome relative isolate flex min-h-full items-center justify-center overflow-hidden py-10">
      <div className="relative z-10 flex w-full max-w-6xl flex-col items-center justify-between gap-10 pb-16 lg:flex-row lg:gap-12 lg:pt-4 lg:pb-24">
        <div className="max-w-xl min-w-0 text-center lg:text-left">
          <span className="inline-flex items-center gap-2.5 rounded-control border border-white bg-white/65 px-4 py-2.5 text-sm font-medium tracking-wide text-fg-muted shadow-xs dark:border-border dark:bg-surface/70">
            <CalendarDays className="size-4 text-primary-text" aria-hidden="true" />
            {dateText}
          </span>
          <h1 className="mt-6 text-3xl leading-snug font-heading tracking-tight wrap-anywhere text-fg sm:text-4xl xl:text-5xl">
            {t('dashboard.greetingLine', { greeting, name: displayName })}
          </h1>
          <p className="mt-4 text-base tracking-wide text-fg-muted md:text-lg">
            {t('dashboard.welcomeBack')}
          </p>
        </div>
        <div className="welcome-mark relative aspect-square w-2/3 shrink-0 sm:w-1/2 lg:w-3/8">
          <img
            src={logoMarkUrl}
            alt={t('dashboard.welcomeAlt')}
            className="size-full object-contain opacity-0 select-none dark:opacity-100"
            draggable={false}
          />
        </div>
      </div>
    </div>
  )
}
