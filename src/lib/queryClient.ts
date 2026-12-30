import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/lib/api/problem'

const ME_QUERY_KEY = ['auth', 'me']

export function createQueryClient() {
  // 세션이 만료되거나 다른 기기에서 로그아웃당하면 아무 API나 401을 받음.
  // 그때 로그인 상태를 null로 바꾸면 RequireAuth가 로그인 화면으로 보냄.
  const onUnauthorized = (error: unknown) => {
    if (error instanceof ApiError && error.status === 401) {
      queryClient.setQueryData(ME_QUERY_KEY, null)
    }
  }

  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: onUnauthorized }),
    mutationCache: new MutationCache({ onError: onUnauthorized }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // 4xx는 다시 시도해도 같음
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
      },
    },
  })
  return queryClient
}
