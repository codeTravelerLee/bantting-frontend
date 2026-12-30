import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { TextAreaField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/toast/ToastContext'
import { api, unwrap } from '@/lib/api/client'
import { ApiError } from '@/lib/api/problem'
import type { components } from '@/lib/api/schema'

type ReportRequest = components['schemas']['ReportRequest']
const REASONS: Record<ReportRequest['reason'], string> = {
  UNPAID: '송금을 안 했어요',
  HOST_RAN_OFF: '방장이 돈만 받고 연락이 끊겼어요',
  FRAUD: '사기·허위 글이에요',
  ABUSE: '욕설·괴롭힘',
  ACCOUNT_SELLING: '계정 판매·공유',
  OTHER: '기타',
}

/** 신고 시트. 같은 대상은 한 번만, 신고 시점 내용이 증거로 저장됨. */
export function ReportSheet({
  targetType,
  targetId,
  onClose,
}: {
  targetType: ReportRequest['targetType']
  targetId: string
  onClose: () => void
}) {
  const [reason, setReason] = useState<ReportRequest['reason']>()
  const [detail, setDetail] = useState('')
  const showToast = useToast()
  const report = useMutation({
    mutationFn: (body: ReportRequest) => unwrap(api.POST('/api/v1/reports', { body })),
  })
  return (
    <BottomSheet open title="신고하기" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(REASONS) as ReportRequest['reason'][]).map((r) => (
            <Chip key={r} selected={reason === r} onClick={() => setReason(r)}>
              {REASONS[r]}
            </Chip>
          ))}
        </div>
        <TextAreaField
          label="자세한 내용 (선택)"
          maxLength={1000}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
        />
        {report.error instanceof ApiError && (
          <p className="text-sm text-red-500">{report.error.message}</p>
        )}
        <Button
          fullWidth
          disabled={!reason || report.isPending}
          onClick={() =>
            report.mutate(
              { targetType, targetId, reason: reason!, detail: detail.trim() || null },
              {
                onSuccess: () => {
                  showToast('신고를 접수했어요. 검토 후 알려드릴게요.')
                  onClose()
                },
              },
            )
          }
        >
          신고하기
        </Button>
      </div>
    </BottomSheet>
  )
}
