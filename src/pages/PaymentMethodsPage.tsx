import { useState } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useAccountActions, usePaymentMethods } from '@/features/account/api'
import { useReauthGuard } from '@/features/account/useReauthGuard'
import { ApiError } from '@/lib/api/problem'

const TYPES = [
  {
    id: 'kakaopay',
    type: 'KAKAOPAY',
    label: '카카오페이 송금 링크',
    placeholder: 'https://qr.kakaopay.com/...',
    hint: '카카오페이 앱 → 송금 → 내 송금코드 → 링크 복사',
  },
  {
    id: 'toss',
    type: 'TOSS',
    label: '토스 아이디',
    placeholder: 'toss.me/아이디 또는 아이디',
    hint: '토스 앱 → 전체 → 토스아이디',
  },
] as const

/** 방장이 돈을 받을 곳. 본인 명의만, 입금받는 중에는 바꿀 수 없음 (TR-05). */
export function PaymentMethodsPage() {
  const methods = usePaymentMethods()
  const { savePaymentMethod, deletePaymentMethod } = useAccountActions()
  const { guard, sheet } = useReauthGuard()
  const showToast = useToast()
  const [values, setValues] = useState<Record<string, string>>({})
  const [confirmed, setConfirmed] = useState(false)
  const onError = (e: unknown) =>
    showToast(e instanceof ApiError ? e.message : '다시 시도해 주세요.')

  return (
    <div className="pb-10">
      <PageHeader title="송금 수단" />
      <div className="flex flex-col gap-6 px-5">
        <p className="rounded-xl bg-stone-50 p-3 text-sm text-stone-600">
          반띵은 돈을 받지 않아요. 내가 방장일 때 참여자가 이 링크로 나에게 직접 송금해요.
        </p>
        {TYPES.map((t) => {
          const current = methods.data?.find((m) => m.type === t.type)
          return (
            <div key={t.id} className="flex flex-col gap-2">
              <TextField
                label={t.label}
                placeholder={current?.value ?? t.placeholder}
                hint={t.hint}
                value={values[t.id] ?? ''}
                onChange={(e) => setValues({ ...values, [t.id]: e.target.value })}
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  disabled={!values[t.id] || !confirmed}
                  onClick={() =>
                    guard(
                      () =>
                        savePaymentMethod
                          .mutateAsync({ type: t.id, value: values[t.id]! })
                          .then((r) => {
                            showToast(
                              r.sharedWithOthers
                                ? '저장했어요. 다른 계정에도 같은 링크가 있어요 — 본인 것인지 확인해 주세요.'
                                : '저장했어요.',
                            )
                            setValues({ ...values, [t.id]: '' })
                          }),
                      onError,
                    )
                  }
                >
                  {current ? '바꾸기' : '등록'}
                </Button>
                {current && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => guard(() => deletePaymentMethod.mutateAsync(t.id), onError)}
                  >
                    삭제
                  </Button>
                )}
              </div>
              {current && <p className="text-xs text-stone-500">현재: {current.value}</p>}
            </div>
          )
        })}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-brand-500"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          본인 명의의 송금 수단이에요
        </label>
      </div>
      {sheet}
    </div>
  )
}
