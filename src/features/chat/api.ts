import { queryOptions, useQuery } from '@tanstack/react-query'
import { api, unwrap } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

export type ChatRoomItem = components['schemas']['ChatRoom']

export const chatQueries = {
  rooms: () =>
    queryOptions({
      queryKey: ['chats'],
      queryFn: ({ signal }) => unwrap(api.GET('/api/v1/chats', { signal })),
      // 목록 화면은 방마다 구독하지 않음 — 가볍게 주기적으로 새로 받음
      refetchInterval: 15_000,
    }),
}

export function useChatRooms() {
  return useQuery(chatQueries.rooms())
}

/** 탭바 배지: 모든 방의 안 읽은 수 합 */
export function useUnreadChatTotal() {
  const { data } = useChatRooms()
  return data?.reduce((sum, r) => sum + r.unreadCount, 0) ?? 0
}
