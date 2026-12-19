import { StrictMode } from 'react'

import { createRoot } from 'react-dom/client'
import 'react-day-picker/style.css'

import '@/styles/tailwind.css'
import { setHttpAuthProvider } from '@/lib/http'
import '@/i18n'
import App from '@/App'
import { getAuthToken } from '@/stores/auth'

setHttpAuthProvider({ getToken: getAuthToken })

async function enableMocking() {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true') {
    const { worker } = await import('@/mocks/browser')
    await worker.start({ onUnhandledFrame: 'bypass' })
  }
}

void enableMocking().then(() => {
  const container = document.getElementById('root')
  if (!container) throw new Error('Root element #root not found')
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
