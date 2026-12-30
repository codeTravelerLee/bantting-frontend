import { useNavigate } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { EmptyState } from '@/components/ui/EmptyState'
import { useNotificationActions, useNotifications } from '@/features/notifications/api'
import { cn } from '@/lib/cn'
import { formatRelative } from '@/lib/format'

export function NotificationsPage() {
  const list = useNotifications()
  const { read, readAll } = useNotificationActions()
  const navigate = useNavigate()
  const items = list.data?.pages.flatMap((p) => p.items) ?? []

  return (
    <div className="pb-10">
      <PageHeader
        title="알림"
        back={false}
        right={
          <button
            type="button"
            className="text-sm font-semibold text-stone-500"
            onClick={() => readAll.mutate()}
          >
            모두 읽음
          </button>
        }
      />
      {list.isFetched && items.length === 0 && (
        <div className="px-5 pt-10">
          <EmptyState title="아직 알림이 없어요" description="참여·마감·입금 소식이 여기 모여요." />
        </div>
      )}
      <ul className="divide-y divide-stone-100">
        {items.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              onClick={() => {
                if (!n.read) read.mutate(n.id)
                if (n.link) navigate(n.link)
              }}
              className={cn(
                'flex w-full flex-col items-start gap-1 px-5 py-4 text-left',
                !n.read && 'bg-brand-50/60',
              )}
            >
              <span className="text-sm">{n.message}</span>
              <span className="text-xs text-stone-400">{formatRelative(n.createdAt)}</span>
            </button>
          </li>
        ))}
      </ul>
      {list.hasNextPage && (
        <button
          type="button"
          className="w-full py-4 text-sm text-stone-500"
          onClick={() => list.fetchNextPage()}
        >
          더 보기
        </button>
      )}
    </div>
  )
}
