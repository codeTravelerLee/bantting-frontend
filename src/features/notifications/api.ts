import {
  infiniteQueryOptions,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { api, unwrap } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

export type Notification = components['schemas']['Notification']
export type NotificationSetting = components['schemas']['NotificationSetting']

export const notificationQueries = {
  all: ['notifications'] as const,
  list: () =>
    infiniteQueryOptions({
      queryKey: ['notifications', 'list'],
      queryFn: ({ pageParam, signal }) =>
        unwrap(
          api.GET('/api/v1/notifications', { params: { query: { cursor: pageParam } }, signal }),
        ),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (last) => last.nextCursor ?? undefined,
    }),
  unread: () => ({
    queryKey: ['notifications', 'unread'],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      unwrap(api.GET('/api/v1/notifications/unread-count', { signal })),
  }),
  settings: () => ({
    queryKey: ['notifications', 'settings'],
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      unwrap(api.GET('/api/v1/notifications/settings', { signal })),
  }),
}

export const useNotifications = () => useInfiniteQuery(notificationQueries.list())
export const useUnreadCount = () => useQuery(notificationQueries.unread())
export const useNotificationSettings = () => useQuery(notificationQueries.settings())

export function useNotificationActions() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: notificationQueries.all })
  return {
    read: useMutation({
      mutationFn: (id: number) =>
        unwrap(api.PUT('/api/v1/notifications/{id}/read', { params: { path: { id } } })),
      onSuccess: refresh,
    }),
    readAll: useMutation({
      mutationFn: () => unwrap(api.POST('/api/v1/notifications/read-all')),
      onSuccess: refresh,
    }),
    setting: useMutation({
      mutationFn: (body: { type: NotificationSetting['type']; enabled: boolean }) =>
        unwrap(api.PUT('/api/v1/notifications/settings', { body })),
      onSuccess: refresh,
    }),
  }
}
