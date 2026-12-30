import { useState } from 'react'
import { ReauthSheet } from '@/features/auth/components/ReauthSheet'
import { ApiError } from '@/lib/api/problem'

/**
 * 민감한 작업이 REAUTH_REQUIRED로 막히면 비밀번호 시트를 띄우고, 확인되면 같은 작업을 다시 함.
 * 사용: const { guard, sheet } = useReauthGuard(); guard(() => mutation.mutateAsync(...))
 */
export function useReauthGuard() {
  const [retry, setRetry] = useState<() => void>()
  const guard = (action: () => Promise<unknown>, onError?: (e: unknown) => void) => {
    action().catch((e: unknown) => {
      if (e instanceof ApiError && e.code === 'REAUTH_REQUIRED')
        setRetry(() => () => void action().catch(onError))
      else onError?.(e)
    })
  }
  const sheet = retry ? (
    <ReauthSheet
      onClose={() => setRetry(undefined)}
      onDone={() => {
        const r = retry
        setRetry(undefined)
        r()
      }}
    />
  ) : null
  return { guard, sheet }
}
