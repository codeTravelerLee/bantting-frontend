import { Bell, House, MessageCircle, Plus, UserRound } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { useUnreadChatTotal } from '@/features/chat/api'
import { useUnreadCount } from '@/features/notifications/api'
import { cn } from '@/lib/cn'

const tabClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'relative flex h-full flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold',
    isActive ? 'text-stone-900' : 'text-stone-400',
  )

function Dot({ count, label }: { count: number; label: string }) {
  if (!count) return null
  return (
    <span
      aria-label={`${label} ${count}개`}
      className="absolute top-2 left-1/2 ml-1.5 min-w-4.5 rounded-full bg-brand-500 px-1 text-center text-[10px] leading-4.5 font-bold text-white"
    >
      {count > 99 ? '99+' : count}
    </span>
  )
}

export function BottomNav() {
  const chats = useUnreadChatTotal()
  const notifications = useUnreadCount().data?.count ?? 0
  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md border-t border-stone-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="flex h-16 items-center">
        <NavLink to="/" end className={tabClass}>
          <House className="size-6" />홈
        </NavLink>
        <NavLink to="/chats" className={tabClass}>
          <MessageCircle className="size-6" />
          채팅
          <Dot count={chats} label="안 읽은 메시지" />
        </NavLink>
        <div className="flex flex-1 justify-center">
          <Link
            to="/new"
            aria-label="반띵 열기"
            className="flex size-13 -translate-y-3 items-center justify-center rounded-full bg-brand-500 text-white shadow-lg shadow-brand-500/30 transition-colors hover:bg-brand-600"
          >
            <Plus className="size-7" strokeWidth={2.5} />
          </Link>
        </div>
        <NavLink to="/notifications" className={tabClass}>
          <Bell className="size-6" />
          알림
          <Dot count={notifications} label="안 읽은 알림" />
        </NavLink>
        <NavLink to="/me" className={tabClass}>
          <UserRound className="size-6" />
          마이
        </NavLink>
      </div>
    </nav>
  )
}
