import { formatRating } from '@/lib/format'
import { useState } from 'react'
import { Bell, ChevronRight, CreditCard, LogOut, Settings, ShieldCheck } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useProfile } from '@/features/account/api'
import { useLogout, useMe } from '@/features/auth/api'
import { useMyPosts } from '@/features/posts/api'
import { PostCard } from '@/features/posts/components/PostCard'
import { cn } from '@/lib/cn'
import { disconnectRealtime } from '@/lib/realtime'

const LINKS = [
  { to: '/me/payment-methods', label: '송금 수단', icon: CreditCard },
  { to: '/me/security', label: '보안·로그인 방법', icon: ShieldCheck },
  { to: '/me/settings', label: '알림·차단·계정 설정', icon: Settings },
  { to: '/notifications', label: '알림함', icon: Bell },
]

export function MyPage() {
  const { data: me } = useMe()
  const profile = useProfile(me?.id ?? '')
  const [tab, setTab] = useState<'JOINED' | 'HOSTED'>('JOINED')
  const posts = useMyPosts(tab)
  const logout = useLogout()
  const navigate = useNavigate()
  if (!me) return null
  const items = posts.data?.pages.flatMap((p) => p.items) ?? []

  return (
    <div className="px-5 pt-6">
      <Link to={`/members/${me.id}`} className="flex items-center gap-3">
        <Avatar name={me.nickname} size="lg" />
        <div>
          <p className="text-lg font-bold">{me.nickname}</p>
          <p className="text-sm text-stone-500">
            {me.school.schoolName} {me.school.campusShortName}
          </p>
        </div>
      </Link>
      {profile.data && (
        <div className="mt-4 grid grid-cols-3 rounded-2xl bg-stone-50 p-3 text-center">
          <Stat label="완료" value={profile.data.completedCount} />
          <Stat label="방장" value={profile.data.hostedCount} />
          <Stat label="별점" value={formatRating(profile.data.ratingAverage)} />
        </div>
      )}

      {me.role !== 'USER' && (
        <Link
          to="/admin"
          className="mt-4 block rounded-xl bg-stone-900 p-3 text-center text-sm font-semibold text-white"
        >
          관리자 화면
        </Link>
      )}
      <ul className="mt-5 divide-y divide-stone-100 rounded-2xl border border-stone-200">
        {LINKS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link to={to} className="flex items-center gap-3 p-4 text-sm font-semibold">
              <Icon className="size-5 text-stone-400" />
              <span className="flex-1">{label}</span>
              <ChevronRight className="size-4 text-stone-300" />
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex gap-4 border-b border-stone-100">
        {(['JOINED', 'HOSTED'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'pb-2 text-sm font-semibold',
              tab === t ? 'border-b-2 border-stone-900' : 'text-stone-400',
            )}
          >
            {t === 'JOINED' ? '참여한 반띵' : '내가 연 반띵'}
          </button>
        ))}
      </div>
      <ul className="mt-4 flex flex-col gap-3">
        {posts.isFetched && items.length === 0 && (
          <EmptyState
            title={tab === 'JOINED' ? '아직 참여한 반띵이 없어요' : '아직 연 반띵이 없어요'}
            description="홈에서 둘러보세요."
          />
        )}
        {items.map((p) => (
          <li key={p.id}>
            <PostCard post={p} />
          </li>
        ))}
      </ul>

      <div className="mt-10 border-t border-stone-100 py-4">
        <p className="text-[13px] text-stone-500">인증 메일 {me.email}</p>
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 -ml-3"
          onClick={() =>
            logout.mutate(undefined, {
              onSettled: () => {
                disconnectRealtime()
                navigate('/login', { replace: true })
              },
            })
          }
        >
          <LogOut className="size-4" />
          로그아웃
        </Button>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <p className="text-lg font-bold">{value}</p>
      <p className="text-xs text-stone-500">{label}</p>
    </div>
  )
}
