import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api, unwrap } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

export type PostSummary = components['schemas']['PostSummary']
export type PostDetail = components['schemas']['PostDetail']
export type Participant = components['schemas']['Participant']
export type CreatePostRequest = components['schemas']['CreatePostRequest']
export type UpdatePostRequest = components['schemas']['UpdatePostRequest']
export type JoinRequest = components['schemas']['JoinRequest']
export type Category = PostSummary['category']
export type FeedSort = 'DEADLINE' | 'LATEST'

export interface Bounds {
  south: number
  north: number
  west: number
  east: number
}

export const postQueries = {
  all: ['posts'] as const,
  feed: (category: Category | undefined, sort: FeedSort, campus?: string) =>
    infiniteQueryOptions({
      queryKey: ['posts', 'feed', { category, sort, campus }],
      queryFn: ({ pageParam, signal }) =>
        unwrap(
          api.GET('/api/v1/posts', {
            params: { query: { category, sort, campus, cursor: pageParam, size: 20 } },
            signal,
          }),
        ),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    }),
  search: (q: string) =>
    infiniteQueryOptions({
      queryKey: ['posts', 'search', q],
      queryFn: ({ pageParam, signal }) =>
        unwrap(
          api.GET('/api/v1/posts/search', { params: { query: { q, cursor: pageParam } }, signal }),
        ),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (last) => last.nextCursor ?? undefined,
      enabled: q.trim().length >= 2,
    }),
  map: (bounds: Bounds | undefined, campus?: string) =>
    queryOptions({
      queryKey: ['posts', 'map', bounds, campus],
      queryFn: ({ signal }) =>
        unwrap(api.GET('/api/v1/posts/map', { params: { query: { ...bounds!, campus } }, signal })),
      enabled: bounds !== undefined,
      placeholderData: (prev) => prev,
    }),
  mine: (role: 'HOSTED' | 'JOINED') =>
    infiniteQueryOptions({
      queryKey: ['posts', 'mine', role],
      queryFn: ({ pageParam, signal }) =>
        unwrap(
          api.GET('/api/v1/posts/mine', { params: { query: { role, cursor: pageParam } }, signal }),
        ),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    }),
  detail: (postId: string) =>
    queryOptions({
      queryKey: ['posts', 'detail', postId],
      queryFn: ({ signal }) =>
        unwrap(api.GET('/api/v1/posts/{postId}', { params: { path: { postId } }, signal })),
      // 내가 "보냈어요"를 누르고 방장 확인을 기다리는 동안엔 자주 새로 받음 (실시간 알림이 끊겨도 완료 화면이 뜨게)
      refetchInterval: (query) => (query.state.data?.me?.paymentState === 'SENT' ? 8_000 : false),
    }),
  reviewTargets: (postId: string) =>
    queryOptions({
      queryKey: ['posts', 'reviewTargets', postId],
      queryFn: ({ signal }) =>
        unwrap(
          api.GET('/api/v1/posts/{postId}/review-targets', {
            params: { path: { postId } },
            signal,
          }),
        ),
    }),
}

export const useFeed = (category: Category | undefined, sort: FeedSort) =>
  useInfiniteQuery(postQueries.feed(category, sort))
export const usePostSearch = (q: string) => useInfiniteQuery(postQueries.search(q))
export const useMapPosts = (bounds: Bounds | undefined) => useQuery(postQueries.map(bounds))
export const useMyPosts = (role: 'HOSTED' | 'JOINED') => useInfiniteQuery(postQueries.mine(role))
export const usePost = (postId: string) => useQuery(postQueries.detail(postId))
export const useReviewTargets = (postId: string, enabled: boolean) =>
  useQuery({ ...postQueries.reviewTargets(postId), enabled })

export function useCreatePost() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreatePostRequest) => unwrap(api.POST('/api/v1/posts', { body })),
    onSuccess: () => qc.invalidateQueries({ queryKey: postQueries.all }),
  })
}

/**
 * 글 하나에 대한 변경(참여·마감·입금 등). 모두 성공하면 그 글 상세와 목록을 다시 읽음.
 * 서버가 상태의 주인이라 낙관적 업데이트는 하지 않음 — 돈이 걸린 화면은 서버 확인이 먼저임.
 */
function usePostMutation<A>(fn: (arg: A) => Promise<unknown>) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => qc.invalidateQueries({ queryKey: postQueries.all }),
  })
}

export function usePostActions(postId: string) {
  const path = { params: { path: { postId } } }
  return {
    update: usePostMutation((body: UpdatePostRequest) =>
      unwrap(api.PUT('/api/v1/posts/{postId}', { ...path, body })),
    ),
    cancel: usePostMutation(() => unwrap(api.POST('/api/v1/posts/{postId}/cancel', path))),
    join: usePostMutation((body: JoinRequest) =>
      unwrap(api.POST('/api/v1/posts/{postId}/participation', { ...path, body })),
    ),
    changeEntry: usePostMutation((body: JoinRequest) =>
      unwrap(api.PATCH('/api/v1/posts/{postId}/participation', { ...path, body })),
    ),
    leave: usePostMutation(() => unwrap(api.DELETE('/api/v1/posts/{postId}/participation', path))),
    reconfirm: usePostMutation(() =>
      unwrap(api.POST('/api/v1/posts/{postId}/participation/reconfirm', path)),
    ),
    close: usePostMutation(() => unwrap(api.POST('/api/v1/posts/{postId}/close', path))),
    complete: usePostMutation(() => unwrap(api.POST('/api/v1/posts/{postId}/complete', path))),
    markSent: usePostMutation((sent: boolean) =>
      unwrap(
        sent
          ? api.PUT('/api/v1/posts/{postId}/participation/sent', path)
          : api.DELETE('/api/v1/posts/{postId}/participation/sent', path),
      ),
    ),
    confirm: usePostMutation(
      ({ memberId, confirmed }: { memberId: string; confirmed: boolean }) => {
        const p = { params: { path: { postId, memberId } } }
        return unwrap(
          confirmed
            ? api.PUT('/api/v1/posts/{postId}/participants/{memberId}/confirmed', p)
            : api.DELETE('/api/v1/posts/{postId}/participants/{memberId}/confirmed', p),
        )
      },
    ),
    /** 방장: 보냈다는 표시가 왔는데 통장에 없음 → 송금 전으로 되돌림 */
    notReceived: usePostMutation(({ memberId }: { memberId: string }) =>
      unwrap(
        api.POST('/api/v1/posts/{postId}/participants/{memberId}/not-received', {
          params: { path: { postId, memberId } },
        }),
      ),
    ),
    remove: usePostMutation(({ memberId }: { memberId: string }) =>
      unwrap(
        api.POST('/api/v1/posts/{postId}/participants/{memberId}/remove', {
          params: { path: { postId, memberId } },
          body: { reason: 'HOST' },
        }),
      ),
    ),
    review: usePostMutation((body: components['schemas']['ReviewRequest']) =>
      unwrap(api.POST('/api/v1/posts/{postId}/reviews', { ...path, body })),
    ),
  }
}
