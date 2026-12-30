import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@/app/App'
import { createQueryClient } from '@/lib/queryClient'
import './index.css'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element #root not found')

const queryClient = createQueryClient()

// 데모 빌드(VITE_DEMO=true)에서만 가짜 백엔드를 켬. 일반 빌드에선 이 분기가 통째로 빠짐
if (import.meta.env.VITE_DEMO === 'true') {
  const { installDemo } = await import('@/demo/install')
  installDemo()
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
