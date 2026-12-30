import { Bell } from 'lucide-react'
import { Link } from 'react-router'
import { useUnreadCount } from '../api'

export function NotificationBell() {
  const unread = useUnreadCount()
  const count = unread.data?.count ?? 0
  return (
    <Link
      to="/notifications"
      aria-label={count > 0 ? `알림 ${count}개 안 읽음` : '알림'}
      className="relative flex size-10 items-center justify-center rounded-full hover:bg-stone-100"
    >
      <Bell className="size-5" />
      {count > 0 && (
        <span className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
