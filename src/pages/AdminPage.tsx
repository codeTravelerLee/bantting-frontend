import { useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useMe } from '@/features/auth/api'
import { CodeInput } from '@/features/auth/twoFactor/CodeInput'
import { api, unwrap } from '@/lib/api/client'
import { ApiError } from '@/lib/api/problem'
import type { components } from '@/lib/api/schema'
import { formatDateTime } from '@/lib/format'

type Status = 'OPEN' | 'RESOLVED' | 'REJECTED'

/** 관리자: OTP 확인 → 신고 처리. 허용 IP·역할·OTP는 서버가 검사함 (AU-18). */
export function AdminPage() {
  const { data: me } = useMe()
  const qc = useQueryClient()
  const [status, setStatus] = useState<Status>('OPEN')
  const reports = useQuery({
    queryKey: ['admin', 'reports', status],
    queryFn: () => unwrap(api.GET('/api/admin/reports', { params: { query: { status } } })),
    retry: false,
  })
  if (me && me.role === 'USER')
    return <p className="p-10 text-center text-sm">관리자만 볼 수 있어요.</p>
  const needsOtp = reports.error instanceof ApiError && reports.error.code === 'ADMIN_TOTP_REQUIRED'

  return (
    <div className="pb-10">
      <PageHeader title="관리자" />
      <div className="px-5">
        {needsOtp ? (
          <OtpGate onDone={() => qc.invalidateQueries({ queryKey: ['admin'] })} />
        ) : reports.error instanceof ApiError ? (
          <p className="text-sm text-red-500">{reports.error.message}</p>
        ) : (
          <>
            <div className="flex gap-2">
              {(['OPEN', 'RESOLVED', 'REJECTED'] as Status[]).map((s) => (
                <Chip key={s} selected={status === s} onClick={() => setStatus(s)}>
                  {{ OPEN: '대기', RESOLVED: '조치', REJECTED: '기각' }[s]}
                </Chip>
              ))}
            </div>
            <p className="mt-2 text-xs text-stone-500">총 {reports.data?.total ?? 0}건</p>
            <ul className="mt-3 flex flex-col gap-3">
              {reports.data?.items.map((r) => (
                <ReportItem key={r.id} report={r} />
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}

function OtpGate({ onDone }: { onDone: () => void }) {
  const verify = useMutation({
    mutationFn: (code: string) => unwrap(api.POST('/api/admin/totp/verify', { body: { code } })),
    onSuccess: onDone,
  })
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">
        관리자 화면은 들어올 때마다 인증 앱의 6자리 코드를 한 번 더 확인해요.
      </p>
      <CodeInput
        allowRecovery={false}
        pending={verify.isPending}
        error={verify.error instanceof ApiError ? verify.error.message : undefined}
        onSubmit={(code) => verify.mutate(code)}
      />
      <Link to="/me/security/2fa" className="text-center text-xs text-stone-500 underline">
        아직 2단계 인증을 안 켰다면: 설정 › 보안에서 켜기
      </Link>
    </div>
  )
}

function ReportItem({ report }: { report: components['schemas']['AdminReport'] }) {
  const qc = useQueryClient()
  const showToast = useToast()
  const resolve = useMutation({
    mutationFn: (body: components['schemas']['ResolveReportRequest']) =>
      unwrap(
        api.POST('/api/admin/reports/{reportId}/resolve', {
          params: { path: { reportId: report.id } },
          body,
        }),
      ),
    onSuccess: () => {
      showToast('처리했어요.')
      void qc.invalidateQueries({ queryKey: ['admin'] })
    },
    onError: (e) => showToast(e instanceof ApiError ? e.message : '실패했어요.'),
  })
  return (
    <li className="rounded-xl border border-stone-200 p-3 text-sm">
      <p className="font-semibold">
        {report.targetType} #{report.targetId} · {report.reason} · 같은 대상{' '}
        {report.sameTargetOpenCount}건
      </p>
      <p className="text-xs text-stone-500">
        {report.reporter.nickname} · {formatDateTime(report.createdAt)}
      </p>
      {report.detail && <p className="mt-1">{report.detail}</p>}
      <pre className="mt-2 max-h-32 overflow-auto rounded-lg bg-stone-50 p-2 text-xs whitespace-pre-wrap">
        {JSON.stringify(report.snapshot, null, 2)}
      </pre>
      {report.status === 'OPEN' && (
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => resolve.mutate({ accept: false, hideTarget: false, sanction: false })}
          >
            기각
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => resolve.mutate({ accept: true, hideTarget: true, sanction: false })}
          >
            숨김만
          </Button>
          <Button
            size="sm"
            onClick={() => resolve.mutate({ accept: true, hideTarget: true, sanction: true })}
          >
            숨김 + 단계 제재
          </Button>
        </div>
      )}
    </li>
  )
}
