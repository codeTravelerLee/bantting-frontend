import { queryOptions, useQuery } from '@tanstack/react-query'
import { api, unwrap } from '@/lib/api/client'

/**
 * 서버 상태는 TanStack Query로만 다룸 (FE-03). 기능마다 `api.ts`에 쿼리 키와 훅을 모음.
 * 쿼리 키는 [기능, 리소스, ...파라미터] 순서.
 */
export const schoolQueries = {
  campuses: (schoolCode: string) =>
    queryOptions({
      queryKey: ['schools', 'campuses', schoolCode],
      queryFn: ({ signal }) =>
        unwrap(
          api.GET('/api/v1/schools/{schoolCode}/campuses', {
            params: { path: { schoolCode } },
            signal,
          }),
        ),
      staleTime: 60 * 60 * 1000, // 기준 데이터라 거의 안 바뀜
    }),
}

export function useCampuses(schoolCode: string) {
  return useQuery(schoolQueries.campuses(schoolCode))
}
