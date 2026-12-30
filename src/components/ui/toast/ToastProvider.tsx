import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ToastContext } from './ToastContext'

const TOAST_DURATION_MS = 2200

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null)
  const timerRef = useRef<number | undefined>(undefined)

  const showToast = useCallback((next: string) => {
    window.clearTimeout(timerRef.current)
    setMessage(next)
    timerRef.current = window.setTimeout(() => setMessage(null), TOAST_DURATION_MS)
  }, [])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  return (
    <ToastContext value={showToast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-28 z-[60] mx-auto flex max-w-md justify-center px-5"
      >
        {message && (
          <p className="rounded-full bg-stone-900/90 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
            {message}
          </p>
        )}
      </div>
    </ToastContext>
  )
}
