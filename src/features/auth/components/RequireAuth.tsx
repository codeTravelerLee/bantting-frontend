import { Navigate, Outlet, useLocation } from 'react-router'
import { ReverifyBanner } from '@/features/account/ReverifyBanner'
import { useRealtimeNotifications } from '@/features/notifications/useRealtimeNotifications'
import { useMe } from '../api'

/**
 * 로그인한 사용자만 들어오는 라우트. 로그인 여부는 서버(/api/v1/me)가 정함.
 * 로그인 화면에서 돌아올 곳을 기억하려고 원래 경로를 state로 넘김.
 */
export function RequireAuth() {
  const { data: me, isPending } = useMe()
  const location = useLocation()
  useRealtimeNotifications(Boolean(me))

  if (isPending) {
    return (
      <div
        className="flex min-h-dvh items-center justify-center"
        role="status"
        aria-label="불러오는 중"
      >
        <span className="size-8 animate-spin rounded-full border-4 border-stone-200 border-t-brand-500" />
      </div>
    )
  }
  if (!me) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return (
    <>
      <ReverifyBanner />
      <Outlet />
    </>
  )
}
