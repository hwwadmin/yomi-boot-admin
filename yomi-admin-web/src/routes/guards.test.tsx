import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthStore } from '@/stores/auth'

import { AuthGuard } from './guards'

vi.mock('@/features/auth/api', () => ({
  changePassword: vi.fn(),
  getCaptcha: vi.fn(),
  getLoginConfig: vi.fn(),
  getProfile: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  updateProfile: vi.fn(),
}))
vi.mock('@/layouts/AdminLayout', () => ({
  AdminLayout: () => <div>admin-layout</div>,
}))

import { getProfile } from '@/features/auth/api'
import type { IdentityView } from '@/api/types'

const identity: IdentityView = {
  id: '1',
  username: 'admin',
  nickname: 'Admin',
  email: '',
  phone: '',
  roles: [],
  permissions: [],
  menus: [{ code: 'system:user', name: '用户', uiPath: '/system/user' }],
}

function LoginProbe() {
  const location = useLocation()
  return <div>login:{location.search}</div>
}

function renderGuard(path: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route path="/403" element={<div>forbidden-page</div>} />
          <Route path="*" element={<AuthGuard />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('AuthGuard', () => {
  it('redirects unauthenticated users to login with redirect query', () => {
    renderGuard('/system/user')
    expect(screen.getByText(/login:\?redirect=%2Fsystem%2Fuser/)).toBeInTheDocument()
  })

  it('renders the layout when profile loads and route is permitted', async () => {
    useAuthStore.getState().setToken('token-1')
    vi.mocked(getProfile).mockResolvedValue(identity)

    renderGuard('/system/user')

    expect(await screen.findByText('admin-layout')).toBeInTheDocument()
  })

  it('redirects to forbidden when route is outside permitted menus', async () => {
    useAuthStore.getState().setToken('token-1')
    vi.mocked(getProfile).mockResolvedValue(identity)

    renderGuard('/system/role')

    expect(await screen.findByText('forbidden-page')).toBeInTheDocument()
  })

  it('logs out from profile error screen and returns to login', async () => {
    useAuthStore.getState().setToken('token-1')
    vi.mocked(getProfile).mockRejectedValueOnce(new Error('network'))
    const user = userEvent.setup()

    renderGuard('/system/user')

    expect(await screen.findByText('加载用户信息失败，请重试')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '退出登录' }))
    expect(useAuthStore.getState().token).toBe('')
    expect(
      await screen.findByText((content) => content.includes('login:?redirect=%2Fsystem%2Fuser')),
    ).toBeInTheDocument()
  })

  it('shows profile load error and retries successfully', async () => {
    useAuthStore.getState().setToken('token-1')
    vi.mocked(getProfile)
      .mockRejectedValueOnce(new Error('network'))
      .mockResolvedValueOnce(identity)
    const user = userEvent.setup()

    renderGuard('/system/user')

    expect(await screen.findByText('加载用户信息失败，请重试')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '重试' }))
    await waitFor(() => expect(screen.getByText('admin-layout')).toBeInTheDocument())
  })
})
