import { QueryClientProvider } from '@tanstack/react-query'
import { render, renderHook, type RenderHookOptions } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { ToastProvider } from '@/components/ui/toast/ToastProvider'
import { createQueryClient } from '@/lib/queryClient'

function createWrapper() {
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { retry: false } })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  )
}

export function renderHookWithQuery<R, P>(hook: (props: P) => R, options?: RenderHookOptions<P>) {
  return renderHook(hook, { wrapper: createWrapper(), ...options })
}

export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: createWrapper() })
}
