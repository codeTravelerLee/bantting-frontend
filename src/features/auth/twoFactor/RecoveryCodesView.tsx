import { useState } from 'react'
import { Copy } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/toast/ToastContext'

/** 복구 코드 10개. 지금 한 번만 보여줌 — 서버엔 해시만 남아서 다시 볼 수 없음. */
export function RecoveryCodesView({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const showToast = useToast()
  const [saved, setSaved] = useState(false)
  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        휴대폰을 잃어버리면 이 코드로 로그인해요. <strong>지금만 보여요.</strong> 메모 앱이나
        비밀번호 관리자에 저장해 두세요. 코드 하나는 한 번만 쓸 수 있어요.
      </p>
      <ol className="grid grid-cols-2 gap-2 rounded-2xl bg-stone-50 p-4 font-mono text-[15px]">
        {codes.map((c) => (
          <li key={c} className="text-center tracking-wider">
            {c}
          </li>
        ))}
      </ol>
      <Button
        variant="outline"
        onClick={() =>
          navigator.clipboard
            .writeText(`반띵 복구 코드\n${codes.join('\n')}`)
            .then(() => showToast('복구 코드를 복사했어요.'))
            .catch(() => showToast('복사하지 못했어요. 직접 적어 두세요.'))
        }
      >
        <Copy className="size-4" />
        모두 복사
      </Button>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-5 accent-brand-500"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
        />
        안전한 곳에 저장했어요
      </label>
      <Button size="lg" fullWidth disabled={!saved} onClick={onDone}>
        완료
      </Button>
    </div>
  )
}
