import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, KeyRound, LockKeyhole, UserRound } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router'
import { z } from 'zod'

import logoUrl from '@/assets/logo.png'
import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { getCaptcha, getLoginConfig, login as loginApi } from '@/features/auth/api'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/auth'

function resolveRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/'
  return raw
}

export function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectTarget = useMemo(
    () => resolveRedirect(searchParams.get('redirect')),
    [searchParams],
  )
  const token = useAuthStore((state) => state.token)
  const setSession = useAuthStore((state) => state.setSession)

  const [captchaRequired, setCaptchaRequired] = useState(true)
  const [captcha, setCaptcha] = useState<{ id: string; image: string } | null>(null)
  const [captchaLoading, setCaptchaLoading] = useState(false)
  const [captchaStale, setCaptchaStale] = useState(false)
  const captchaLoadingRef = useRef(false)

  const schema = useMemo(
    () =>
      z.object({
        username: z.string().trim().min(1, t('auth.validation.usernameRequired')),
        password: z.string().min(1, t('auth.validation.passwordRequired')),
        captchaCode: captchaRequired
          ? z.string().trim().min(1, t('auth.validation.captchaRequired'))
          : z.string(),
      }),
    [captchaRequired, t],
  )

  type LoginForm = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '', captchaCode: '' },
    mode: 'onTouched',
  })

  const refreshCaptcha = useCallback(async (silent = false) => {
    if (captchaLoadingRef.current) return
    captchaLoadingRef.current = true
    setCaptchaLoading(true)
    try {
      const challenge = await getCaptcha({ silent })
      setCaptcha({ id: challenge.id, image: challenge.image })
      setCaptchaStale(false)
    } catch {
      // 失败提示由请求层统一处理，保留当前图片
    } finally {
      captchaLoadingRef.current = false
      setCaptchaLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const config = await getLoginConfig()
        if (cancelled) return
        setCaptchaRequired(config.captchaRequired)
        if (config.captchaRequired) await refreshCaptcha()
      } catch {
        if (cancelled) return
        setCaptchaRequired(true)
        await refreshCaptcha()
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refreshCaptcha])

  useEffect(() => {
    if (token) navigate(redirectTarget, { replace: true })
  }, [token, navigate, redirectTarget])

  const onSubmit = handleSubmit(async (values) => {
    const requireCaptcha = captchaRequired
    try {
      const result = await loginApi({
        username: values.username.trim(),
        password: values.password,
        captchaId: requireCaptcha ? (captcha?.id ?? '') : '',
        captchaCode: requireCaptcha ? values.captchaCode.trim() : '',
      })
      setSession(result.token, result.user)
      toast.success(t('auth.success'))
      navigate(redirectTarget, { replace: true })
    } catch {
      setValue('captchaCode', '')
      setCaptchaStale(true)
      if (requireCaptcha) await refreshCaptcha(true)
    }
  })

  const showMockTip = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true'
  const inputClassName = 'rounded-xl'

  return (
    <div className="flex min-h-full bg-bg">
      <section className="hidden flex-col justify-between border-r border-border bg-surface-muted p-10 lg:flex lg:w-5/12">
        <div className="flex items-center gap-3">
          <img src={logoUrl} alt="" className="size-10 shrink-0" aria-hidden="true" />
          <span className="text-base font-semibold tracking-tight text-fg">Yomi Admin</span>
        </div>
        <div className="max-w-md">
          <p className="text-2xl leading-snug font-semibold tracking-tight text-fg">
            {t('auth.slogan')}
          </p>
          <p className="mt-3 text-sm text-fg-muted">{t('auth.subtitle')}</p>
        </div>
      </section>

      <section className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img src={logoUrl} alt="" className="size-8 shrink-0" aria-hidden="true" />
            <span className="text-base font-semibold tracking-tight text-fg">Yomi Admin</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-fg">{t('menu.login')}</h1>
          <p className="mt-1.5 mb-7 text-sm text-fg-muted">{t('auth.subtitle')}</p>

          <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
            <FormField
              label={t('auth.username')}
              htmlFor="login-username"
              required
              error={errors.username?.message}
            >
              <Input
                id="login-username"
                autoComplete="username"
                maxLength={64}
                placeholder={t('auth.usernamePlaceholder')}
                leadingIcon={<UserRound className="size-4" aria-hidden="true" />}
                inputClassName={inputClassName}
                invalid={Boolean(errors.username)}
                {...register('username')}
              />
            </FormField>

            <FormField
              label={t('auth.password')}
              htmlFor="login-password"
              required
              error={errors.password?.message}
            >
              <PasswordInput
                id="login-password"
                autoComplete="current-password"
                maxLength={72}
                placeholder={t('auth.passwordPlaceholder')}
                leadingIcon={<LockKeyhole className="size-4" aria-hidden="true" />}
                inputClassName={inputClassName}
                invalid={Boolean(errors.password)}
                {...register('password')}
              />
            </FormField>

            {captchaRequired && (
              <FormField
                label={t('auth.captcha')}
                htmlFor="login-captcha"
                required
                error={errors.captchaCode?.message}
              >
                <div className="flex items-center gap-2.5">
                  <Input
                    id="login-captcha"
                    autoComplete="off"
                    maxLength={8}
                    placeholder={t('auth.captchaPlaceholder')}
                    leadingIcon={<KeyRound className="size-4" aria-hidden="true" />}
                    inputClassName={inputClassName}
                    invalid={Boolean(errors.captchaCode)}
                    {...register('captchaCode')}
                  />
                  <button
                    type="button"
                    disabled={captchaLoading}
                    aria-label={t('auth.captchaRefreshTitle')}
                    title={t('auth.captchaRefreshTitle')}
                    className="relative flex h-10 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-surface-muted text-xs text-fg-subtle transition-colors hover:border-border-strong disabled:cursor-wait"
                    onClick={() => void refreshCaptcha()}
                  >
                    {captcha ? (
                      <img
                        src={captcha.image}
                        alt={t('auth.captchaAlt')}
                        className="size-full object-fill"
                      />
                    ) : (
                      <span>
                        {captchaLoading ? t('auth.captchaLoading') : t('auth.captchaLoad')}
                      </span>
                    )}
                    {captcha && captchaStale && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-center text-xs leading-tight text-white">
                        {t('auth.captchaStale.line1')}
                        <br />
                        {t('auth.captchaStale.line2')}
                      </span>
                    )}
                  </button>
                </div>
              </FormField>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={isSubmitting}
              className="mt-2 w-full rounded-xl"
            >
              {t('auth.submit')}
              {!isSubmitting && <ArrowRight className="size-4" aria-hidden="true" />}
            </Button>
          </form>

          {showMockTip && (
            <p className="mt-4 text-center text-xs text-fg-subtle">{t('auth.mockTip')}</p>
          )}
        </div>
      </section>
    </div>
  )
}
