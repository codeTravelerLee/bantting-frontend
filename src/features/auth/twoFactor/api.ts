import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

export type TwoFactorStatus = components['schemas']['TwoFactorStatus']
export type TwoFactorSetup = components['schemas']['TwoFactorSetup']

const KEY = ['auth', '2fa'] as const

export const twoFactorQueries = {
  status: () =>
    queryOptions({
      queryKey: KEY,
      queryFn: ({ signal }) => unwrap(api.GET('/api/v1/me/2fa', { signal })),
    }),
}

export const useTwoFactorStatus = () => useQuery(twoFactorQueries.status())

/** 켜기·끄기·재발급은 서버가 최근 재인증을 요구함 (REAUTH_REQUIRED) → useReauthGuard와 같이 씀 */
export function useTwoFactorActions() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: KEY })
  return {
    setup: useMutation({ mutationFn: () => unwrap(api.POST('/api/v1/me/2fa/setup')) }),
    enable: useMutation({
      mutationFn: (code: string) => unwrap(api.POST('/api/v1/me/2fa/enable', { body: { code } })),
      onSuccess: refresh,
    }),
    disable: useMutation({
      mutationFn: (code: string) => unwrap(api.POST('/api/v1/me/2fa/disable', { body: { code } })),
      onSuccess: refresh,
    }),
    regenerate: useMutation({
      mutationFn: () => unwrap(api.POST('/api/v1/me/2fa/recovery-codes')),
      onSuccess: refresh,
    }),
  }
}
