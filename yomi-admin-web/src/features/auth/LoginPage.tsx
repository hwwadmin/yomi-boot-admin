import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, KeyRound, LockKeyhole, UserRound } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useSearchParams } from 'react-router'

import logoMarkUrl from '@/assets/logo-mark.png'
import { FormField } from '@/components/admin/form-field'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { getCaptcha, getLoginConfig, login as loginApi } from '@/features/auth/api'
import { profileQueryKey } from '@/features/auth/queries'
import { createLoginSchema, type LoginForm } from '@/features/auth/schema'
import { queryKeys } from '@/lib/queryKeys'
import { toast } from '@/lib/toast'
import { useAuthStore } from '@/stores/auth'

import './login.css'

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
  const setToken = useAuthStore((state) => state.setToken)
  const queryClient = useQueryClient()
  const [captchaStale, setCaptchaStale] = useState(false)

  const configQuery = useQuery({
    queryKey: queryKeys.auth.config,
    queryFn: ({ signal }) => getLoginConfig(signal),
    staleTime: Infinity,
    retry: false,
  })
  const captchaRequired = configQuery.data?.captchaRequired ?? true
  const captchaQuery = useQuery({
    queryKey: queryKeys.auth.captcha,
    queryFn: ({ signal }) => getCaptcha({ signal }),
    enabled: captchaRequired,
    staleTime: 0,
    gcTime: 0,
    retry: false,
  })
  const captcha = captchaQuery.data ?? null
  const captchaLoading = captchaQuery.isFetching

  const schema = useMemo(() => createLoginSchema(t, captchaRequired), [captchaRequired, t])

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '', captchaCode: '' },
    mode: 'onTouched',
  })

  const loginMutation = useMutation({
    mutationFn: loginApi,
    onSuccess: (result) => {
      setToken(result.token)
      queryClient.setQueryData(profileQueryKey(result.token), result.user)
      toast.success(t('auth.success'))
      navigate(redirectTarget, { replace: true })
    },
    onError: () => {
      setValue('captchaCode', '')
      setCaptchaStale(true)
    },
  })

  const onSubmit = handleSubmit((values) => {
    loginMutation.mutate({
      username: values.username.trim(),
      password: values.password,
      captchaId: captchaRequired ? (captcha?.id ?? '') : '',
      captchaCode: captchaRequired ? values.captchaCode.trim() : '',
    })
  })

  function refreshCaptcha() {
    setCaptchaStale(false)
    void captchaQuery.refetch()
  }

  if (token) return <Navigate to={redirectTarget} replace />

  const showMockTip = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true'

  return (
    <main className="login-page grid min-h-full grid-cols-1 place-items-center px-4.5 py-4 sm:py-8">
      <section className="login-card w-full min-w-0 px-6.25 pt-8 pb-7.5 sm:px-11 sm:pt-10.5 sm:pb-11">
        <img src={logoMarkUrl} alt="" className="mx-auto h-12.25 w-auto sm:h-13.75" />
        <h1 className="mt-3 text-center font-display text-2xl leading-tight font-heading tracking-tight text-white sm:text-3xl">
          Yomi Admin<span className="sr-only"> · {t('menu.login')}</span>
        </h1>
        <p className="mt-1.5 mb-7 text-center text-caption tracking-widest text-fg-muted sm:mb-8 sm:text-sm">
          {t('auth.subtitle')}
        </p>

        <form className="flex flex-col gap-4.5 sm:gap-5" onSubmit={onSubmit} noValidate>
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
              inputClassName="login-input"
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
              inputClassName="login-input"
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
                  inputClassName="login-input"
                  invalid={Boolean(errors.captchaCode)}
                  {...register('captchaCode')}
                />
                <button
                  type="button"
                  disabled={captchaLoading}
                  aria-label={t('auth.captchaRefreshTitle')}
                  title={t('auth.captchaRefreshTitle')}
                  className="login-captcha relative flex h-11.5 w-2/5 max-w-28 shrink-0 items-center justify-center overflow-hidden rounded-control text-xs transition-opacity hover:opacity-90 disabled:cursor-wait sm:h-12 sm:max-w-36"
                  onClick={refreshCaptcha}
                >
                  {captcha ? (
                    <img
                      src={captcha.image}
                      alt={t('auth.captchaAlt')}
                      className="size-full object-fill"
                    />
                  ) : (
                    <span>{captchaLoading ? t('auth.captchaLoading') : t('auth.captchaLoad')}</span>
                  )}
                  {captcha && captchaStale && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/70 text-center text-xs leading-tight text-white">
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
            loading={loginMutation.isPending}
            className="mt-2.5 h-12 w-full gap-2.5 rounded-control text-label font-semibold tracking-wider sm:h-12.25"
          >
            {t('auth.submit')}
            {!loginMutation.isPending && <ArrowRight className="size-4" aria-hidden="true" />}
          </Button>
        </form>

        {showMockTip && (
          <p className="mt-4 text-center text-xs text-fg-subtle">{t('auth.mockTip')}</p>
        )}
      </section>
    </main>
  )
}
