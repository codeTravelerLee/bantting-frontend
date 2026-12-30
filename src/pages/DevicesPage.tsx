import { Monitor, Smartphone } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/toast/ToastContext'
import {
  useRevokeOtherSessions,
  useRevokeSession,
  useSessions,
  type DeviceSession,
} from '@/features/auth/api'

/** 로그인된 기기 목록과 원격 로그아웃. 폰을 잃어버렸을 때 여기서 끊음. */
export function DevicesPage() {
  const sessions = useSessions()
  const revoke = useRevokeSession()
  const revokeOthers = useRevokeOtherSessions()
  const showToast = useToast()
  const others = sessions.data?.filter((s) => !s.current) ?? []

  return (
    <div className="pb-10">
      <PageHeader title="로그인된 기기" />
      <ul className="flex flex-col divide-y divide-stone-100 px-5">
        {sessions.data?.map((session) => (
          <li key={session.id} className="flex items-center gap-3 py-4">
            <DeviceIcon userAgent={session.userAgent} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {describeDevice(session.userAgent)}
                {session.current && (
                  <span className="ml-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">
                    이 기기
                  </span>
                )}
              </p>
              <p className="text-xs text-stone-500">
                {session.ip} · 마지막 사용 {formatRelative(session.lastAccessedAt)}
              </p>
            </div>
            {!session.current && (
              <Button
                variant="ghost"
                size="sm"
                disabled={revoke.isPending}
                onClick={() =>
                  revoke.mutate(session.id, { onSuccess: () => showToast('로그아웃시켰어요.') })
                }
              >
                로그아웃
              </Button>
            )}
          </li>
        ))}
      </ul>
      {others.length > 0 && (
        <div className="px-5 pt-4">
          <Button
            variant="secondary"
            fullWidth
            disabled={revokeOthers.isPending}
            onClick={() =>
              revokeOthers.mutate(undefined, {
                onSuccess: () => showToast('이 기기만 남기고 모두 로그아웃했어요.'),
              })
            }
          >
            다른 기기 모두 로그아웃
          </Button>
        </div>
      )}
    </div>
  )
}

function DeviceIcon({ userAgent }: Pick<DeviceSession, 'userAgent'>) {
  const Icon = /Mobile|Android|iPhone/i.test(userAgent) ? Smartphone : Monitor
  return <Icon className="size-6 shrink-0 text-stone-400" />
}

/** 대략적인 기기 이름. 정확할 필요는 없음 — 사용자가 "내 거 맞나" 알아볼 정도면 됨. */
function describeDevice(userAgent: string) {
  const os = /iPhone|iPad/.test(userAgent)
    ? 'iOS'
    : /Android/.test(userAgent)
      ? 'Android'
      : /Mac OS X/.test(userAgent)
        ? 'macOS'
        : /Windows/.test(userAgent)
          ? 'Windows'
          : '알 수 없는 기기'
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Chrome\//.test(userAgent)
      ? 'Chrome'
      : /Safari\//.test(userAgent)
        ? 'Safari'
        : /Firefox\//.test(userAgent)
          ? 'Firefox'
          : ''
  return browser ? `${os} · ${browser}` : os
}

function formatRelative(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)}시간 전`
  return `${Math.round(minutes / 60 / 24)}일 전`
}
