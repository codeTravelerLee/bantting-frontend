import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from '@/lib/api/client'
import { ApiError, toApiError } from '@/lib/api/problem'
import type { components } from '@/lib/api/schema'

export type SignupRequest = components['schemas']['SignupRequest']
export type Terms = components['schemas']['TermsResponse']
export type Me = components['schemas']['MemberResponse']
export type LoginRequest = components['schemas']['LoginRequest']
export type DeviceSession = components['schemas']['DeviceSessionResponse']
export type LoginMethods = components['schemas']['LoginMethodsResponse']

export const ME_QUERY_KEY = ['auth', 'me'] as const

export const authQueries = {
  terms: () =>
    queryOptions({
      queryKey: ['auth', 'terms'],
      queryFn: ({ signal }) => unwrap(api.GET('/api/v1/terms', { signal })),
      staleTime: Infinity,
    }),
  /**
   * 로그인 상태의 단일 출처. 401이면 에러가 아니라 null(로그아웃 상태)로 둠.
   * 다른 API가 401을 받으면 queryClient.ts가 이 값을 null로 바꿈.
   */
  me: () =>
    queryOptions({
      queryKey: ME_QUERY_KEY,
      queryFn: async ({ signal }): Promise<Me | null> => {
        try {
          return await unwrap(api.GET('/api/v1/me', { signal }))
        } catch (error) {
          if (error instanceof ApiError && error.status === 401) return null
          throw error
        }
      },
      staleTime: 5 * 60 * 1000,
    }),
  /** 소셜 로그인에서 넘어온 가입인지. 204면 null. */
  pendingSocial: () =>
    queryOptions({
      queryKey: ['auth', 'pendingSocial'],
      queryFn: async ({ signal }) => {
        const result = await unwrap(api.GET('/api/v1/auth/oauth2/pending', { signal }))
        return result ?? null
      },
    }),
  loginMethods: () =>
    queryOptions({
      queryKey: ['auth', 'loginMethods'],
      queryFn: ({ signal }) => unwrap(api.GET('/api/v1/me/login-methods', { signal })),
    }),
  sessions: () =>
    queryOptions({
      queryKey: ['auth', 'sessions'],
      queryFn: ({ signal }) => unwrap(api.GET('/api/v1/me/sessions', { signal })),
    }),
}

/** 가입 화면에 들어오자마자 부름. */
export function useTerms() {
  return useQuery(authQueries.terms())
}

export function useMe() {
  return useQuery(authQueries.me())
}

export function useRequestSignupCode() {
  return useMutation({
    mutationFn: (email: string) =>
      unwrap(api.POST('/api/v1/auth/signup/email-verifications', { body: { email } })),
  })
}

export function useConfirmSignupCode() {
  return useMutation({
    mutationFn: (body: { email: string; code: string }) =>
      unwrap(api.POST('/api/v1/auth/signup/email-verifications/confirm', { body })),
  })
}

/** 가입하면 서버가 바로 로그인시킴. 응답(내 정보)을 me 캐시에 그대로 넣어 요청 한 번을 아낌. */
export function useSignup() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: SignupRequest) => unwrap(api.POST('/api/v1/auth/signup', { body })),
    onSuccess: (me) => queryClient.setQueryData(ME_QUERY_KEY, me),
  })
}

/** 결과가 두 가지: 바로 로그인됐거나(done), 2단계 인증 코드가 더 필요하다(mfa, HTTP 202). */
export type LoginOutcome = { kind: 'done' } | { kind: 'mfa' }

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: LoginRequest): Promise<LoginOutcome> => {
      const { data, error, response } = await api.POST('/api/v1/auth/login', { body })
      if (error !== undefined || !response.ok) throw toApiError(error, response)
      if (response.status === 202) return { kind: 'mfa' }
      queryClient.setQueryData(ME_QUERY_KEY, data)
      return { kind: 'done' }
    },
  })
}

/** 로그인 2단계: 인증 앱 6자리 또는 복구 코드. 성공하면 서버가 알려준 곳(returnTo)으로 감. */
export function useLoginMfa() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => unwrap(api.POST('/api/v1/auth/login/mfa', { body: { code } })),
    onSuccess: (res) => queryClient.setQueryData(ME_QUERY_KEY, res.me),
  })
}

/** 로그아웃하면 다른 사람 데이터가 화면에 남지 않게 캐시를 통째로 비움. */
export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/auth/logout')),
    onSettled: () => {
      queryClient.clear()
      queryClient.setQueryData(ME_QUERY_KEY, null)
    },
  })
}

export function useSessions() {
  return useQuery(authQueries.sessions())
}

export function useRevokeSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (sessionId: string) =>
      unwrap(api.DELETE('/api/v1/me/sessions/{sessionId}', { params: { path: { sessionId } } })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authQueries.sessions().queryKey }),
  })
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(api.DELETE('/api/v1/me/sessions')),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authQueries.sessions().queryKey }),
  })
}

export function usePendingSocial(enabled: boolean) {
  return useQuery({ ...authQueries.pendingSocial(), enabled })
}

export function useLoginMethods() {
  return useQuery(authQueries.loginMethods())
}

export function useReauthenticate() {
  return useMutation({
    mutationFn: (password: string) =>
      unwrap(api.POST('/api/v1/auth/reauthenticate', { body: { password } })),
  })
}

export function useUnlinkProvider() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (provider: 'google' | 'kakao') =>
      unwrap(api.DELETE('/api/v1/me/login-methods/{provider}', { params: { path: { provider } } })),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: authQueries.loginMethods().queryKey }),
  })
}
