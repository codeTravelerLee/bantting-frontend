import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useAccountActions, useBlocks } from '@/features/account/api'
import { useReauthGuard } from '@/features/account/useReauthGuard'
import { useMe } from '@/features/auth/api'
import {
  useNotificationActions,
  useNotificationSettings,
  type NotificationSetting,
} from '@/features/notifications/api'
import { useCampuses } from '@/features/schools/api'
import { Chip } from '@/components/ui/Chip'
import { ApiError } from '@/lib/api/problem'
import { disconnectRealtime } from '@/lib/realtime'
import { useNavigate } from 'react-router'

const LABEL: Record<NotificationSetting['type'], string> = {
  POST_JOINED: '내 반띵에 누가 참여했을 때',
  POST_LEFT: '참여자가 나갔을 때',
  PAYMENT_REQUESTED: '마감 후 송금 요청',
  PAYMENT_SENT: '참여자가 송금했다고 표시했을 때',
  PAYMENT_CONFIRMED: '방장이 입금을 확인했을 때',
  PAYMENT_NOT_RECEIVED: '방장이 입금을 찾지 못했을 때',
  PAYMENT_OVERDUE: '입금 기한이 지났을 때',
  PARTICIPANT_REMOVED: '참여가 취소됐을 때',
  RECONFIRM_REQUESTED: '조건 변경 확인 요청',
  RECONFIRM_EXPIRED: '조건 변경 미응답 자동 취소',
  POST_CANCELLED: '반띵이 취소됐을 때',
  POST_COMPLETED: '반띵 완료',
  REVIEW_RECEIVED: '후기를 받았을 때',
  REPORT_RESOLVED: '신고 처리 결과',
  SANCTIONED: '이용 제한 안내',
}

export function SettingsPage() {
  const { data: me } = useMe()
  const campuses = useCampuses(me?.school.schoolCode ?? '')
  const settings = useNotificationSettings()
  const blocks = useBlocks()
  const { setting } = useNotificationActions()
  const actions = useAccountActions()
  const { guard, sheet } = useReauthGuard()
  const showToast = useToast()
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const onError = (e: unknown) =>
    showToast(e instanceof ApiError ? e.message : '다시 시도해 주세요.')

  return (
    <div className="pb-16">
      <PageHeader title="설정" />
      <div className="flex flex-col gap-8 px-5">
        <section className="flex flex-col gap-3">
          <h2 className="font-bold">프로필</h2>
          <TextField
            label="닉네임 (30일에 한 번)"
            placeholder={me?.nickname}
            maxLength={12}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
          />
          <Button
            size="sm"
            disabled={!nickname.trim()}
            onClick={() =>
              actions.updateProfile.mutate(
                { nickname: nickname.trim() },
                {
                  onSuccess: () => {
                    setNickname('')
                    showToast('바꿨어요.')
                  },
                  onError,
                },
              )
            }
          >
            닉네임 바꾸기
          </Button>
          <div className="flex flex-wrap gap-2">
            {campuses.data?.map((c) => (
              <Chip
                key={c.code}
                selected={me?.school.campusCode === c.code}
                onClick={() => actions.updateProfile.mutate({ campusCode: c.code }, { onError })}
              >
                {c.shortName}
              </Chip>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-2 font-bold">알림</h2>
          <ul className="flex flex-col gap-2">
            {settings.data?.map((s) => (
              <li key={s.type} className="flex items-center justify-between text-sm">
                <span>{LABEL[s.type]}</span>
                <input
                  type="checkbox"
                  className="size-5 accent-brand-500"
                  checked={s.enabled}
                  disabled={s.locked}
                  aria-label={LABEL[s.type]}
                  onChange={(e) => setting.mutate({ type: s.type, enabled: e.target.checked })}
                />
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-2 font-bold">차단한 사람</h2>
          {blocks.data?.length === 0 && <p className="text-sm text-stone-400">없어요.</p>}
          <ul className="flex flex-col gap-2">
            {blocks.data?.map((b) => (
              <li key={b.id} className="flex items-center justify-between text-sm">
                {b.nickname}
                <Button size="sm" variant="ghost" onClick={() => actions.unblock.mutate(b.id)}>
                  해제
                </Button>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="font-bold">비밀번호</h2>
          <TextField
            label="새 비밀번호 (10자 이상)"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button
            size="sm"
            disabled={password.length < 10}
            onClick={() =>
              guard(
                () =>
                  actions.changePassword.mutateAsync(password).then(() => {
                    setPassword('')
                    showToast('바꿨어요. 다른 기기는 로그아웃됐어요.')
                  }),
                onError,
              )
            }
          >
            비밀번호 바꾸기
          </Button>
        </section>

        <section className="border-t border-stone-100 pt-6">
          <h2 className="font-bold">탈퇴</h2>
          <p className="mt-1 text-xs text-stone-500">
            진행 중인 반띵이 있으면 탈퇴할 수 없어요. 탈퇴 후 1년간 먹튀 대응용 최소 정보가
            보관되고, 30일 동안 다시 가입할 수 없어요.
          </p>
          <Button
            className="mt-3"
            size="sm"
            variant="danger"
            onClick={() => {
              if (!window.confirm('정말 탈퇴할까요?')) return
              guard(
                () =>
                  actions.withdraw.mutateAsync().then(() => {
                    disconnectRealtime()
                    navigate('/login', { replace: true })
                  }),
                onError,
              )
            }}
          >
            탈퇴하기
          </Button>
        </section>
      </div>
      {sheet}
    </div>
  )
}
