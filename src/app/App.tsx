import { RouterProvider } from 'react-router'
import { MobileFrame } from '@/components/layout/MobileFrame'
import { ToastProvider } from '@/components/ui/toast/ToastProvider'
import { router } from './router'

export function App() {
  return (
    <ToastProvider>
      <MobileFrame>
        <RouterProvider router={router} />
      </MobileFrame>
    </ToastProvider>
  )
}
