import { Link } from 'react-router'
import { EmptyState } from '@/components/ui/EmptyState'
import { buttonStyles } from '@/components/ui/buttonStyles'
import { useChatRooms, type ChatRoomItem } from '@/features/chat/api'
import { StatusBadge } from '@/features/posts/components/PostBadges'
import { CATEGORY_META } from '@/features/posts/constants'
import { toCategoryId } from '@/features/posts/model'
import { cn } from '@/lib/cn'
import { formatRelative } from '@/lib/format'

/** 채팅 탭: 내가 참여 중인 반띵 방들. 마지막 대화가 최근인 순. */
export function ChatListPage() {
  const rooms = useChatRooms()
  return (
    <div>
      <header className="sticky top-0 z-30 flex h-14 items-center border-b border-stone-100 bg-white/95 px-5 backdrop-blur">
        <h1 className="text-[20px] font-bold">채팅</h1>
      </header>
      {rooms.isPending ? null : rooms.data?.length ? (
        <ul className="divide-y divide-stone-100">
          {rooms.data.map((room) => (
            <RoomRow key={room.post.id} room={room} />
          ))}
        </ul>
      ) : (
        <EmptyState
          title="참여 중인 채팅방이 없어요"
          description="반띵에 참여하면 여기서 같이 이야기할 수 있어요."
          action={
            <Link to="/" className={buttonStyles({ variant: 'outline' })}>
              반띵 둘러보기
            </Link>
          }
        />
      )}
    </div>
  )
}

function RoomRow({ room }: { room: ChatRoomItem }) {
  const meta = CATEGORY_META[toCategoryId(room.post.category)]
  const Icon = meta.icon
  const last = room.lastMessage
  const preview = last
    ? last.type === 'SYSTEM'
      ? last.content
      : `${last.sender?.nickname ?? ''}: ${last.content}`
    : '아직 대화가 없어요. 먼저 인사해 보세요!'
  return (
    <li>
      <Link
        to={`/chats/${room.post.id}`}
        className="flex items-center gap-3 px-5 py-3.5 transition-colors hover:bg-stone-50"
      >
        <span
          className={cn(
            'flex size-12 shrink-0 items-center justify-center rounded-2xl',
            meta.tone.soft,
          )}
        >
          {room.post.thumbnail ? (
            <img
              src={room.post.thumbnail.url}
              alt=""
              className="size-12 rounded-2xl object-cover"
            />
          ) : (
            <Icon className={cn('size-6', meta.tone.icon)} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate font-semibold">{room.post.title}</p>
            <span className="shrink-0 text-xs text-stone-400">{room.post.participantCount}</span>
          </div>
          <p
            className={cn(
              'mt-0.5 truncate text-sm',
              room.unreadCount ? 'text-stone-800' : 'text-stone-500',
            )}
          >
            {preview}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="text-xs text-stone-400">
            {formatRelative(last?.createdAt ?? room.post.createdAt)}
          </span>
          {room.unreadCount > 0 ? (
            <span
              className="min-w-5 rounded-full bg-brand-500 px-1.5 text-center text-xs leading-5 font-bold text-white"
              aria-label={`안 읽은 메시지 ${room.unreadCount}개`}
            >
              {room.unreadCount > 99 ? '99+' : room.unreadCount}
            </span>
          ) : (
            <StatusBadge post={room.post} />
          )}
        </div>
      </Link>
    </li>
  )
}
