import { useEffect, useState } from 'react'
import { ChevronRight, KeyRound } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { PageHeader } from '@/components/layout/PageHeader'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/toast/ToastContext'
import { useLoginMethods, useUnlinkProvider } from '@/features/auth/api'
import { ReauthSheet } from '@/features/auth/components/ReauthSheet'
import { TwoFactorSection } from '@/features/auth/twoFactor/TwoFactorSection'
import {
  SOCIAL_ERROR_MESSAGES,
  SOCIAL_PROVIDERS,
  startSocial,
  type SocialProviderId,
} from '@/features/auth/social'
import { ApiError } from '@/lib/api/problem'

const RETURN_TO = '/me/security'

/** 로그인 방법(비밀번호·구글·카카오), 2단계 인증, 기기 목록. */
export function SecurityPage() {
  const methods = useLoginMethods()
  const unlink = useUnlinkProvider()
  const showToast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  // 재인증이 필요해서 멈춘 작업. 비밀번호 확인이 끝나면 이어서 함.
  const [pendingUnlink, setPendingUnlink] = useState<SocialProviderId>()

  // 소셜 연결·재인증에서 돌아오면 결과가 쿼리로 붙어 옴. 한 번 보여주고 지움.
  useEffect(() => {
    const linked = searchParams.get('linked')
    const error = searchParams.get('socialError')
    if (!linked && !error && !searchParams.has('reauthenticated')) return
    if (linked) showToast('연결했어요.')
    if (error) showToast(SOCIAL_ERROR_MESSAGES[error] ?? SOCIAL_ERROR_MESSAGES.SOCIAL_LOGIN_FAILED)
    if (searchParams.has('reauthenticated')) showToast('본인 확인을 마쳤어요. 다시 시도해 주세요.')
    setSearchParams({}, { replace: true })
  }, [searchParams, setSearchParams, showToast])

  const linked = new Set(methods.data?.linkedProviders.map((p) => p.toLowerCase()))

  const doUnlink = (provider: SocialProviderId) => {
    unlink.mutate(provider, {
      onSuccess: () => showToast('연결을 해제했어요.'),
      onError: (error) => {
        if (error instanceof ApiError && error.code === 'REAUTH_REQUIRED') {
          if (methods.data?.hasPassword) {
            setPendingUnlink(provider)
          } else {
            // 비밀번호가 없는 계정은 연결된 소셜로 본인 확인. 돌아오면 버튼을 한 번 더 누름.
            startSocial(provider, 'reauth', RETURN_TO)
          }
          return
        }
        showToast(error instanceof ApiError ? error.message : '다시 시도해 주세요.')
      },
    })
  }

  return (
    <div className="pb-10">
      <PageHeader title="보안·로그인" />

      <section className="px-5">
        <h2 className="mb-2 text-sm font-semibold text-stone-500">로그인 방법</h2>
        <ul className="divide-y divide-stone-100 rounded-2xl border border-stone-200">
          <li className="flex items-center gap-3 p-4">
            <KeyRound className="size-5 text-stone-400" />
            <span className="flex-1 text-sm font-semibold">학교 메일 + 비밀번호</span>
            <span className="text-sm text-stone-500">
              {methods.data?.hasPassword ? '사용 중' : '설정 안 함'}
            </span>
          </li>
          {SOCIAL_PROVIDERS.map((p) => (
            <li key={p.id} className="flex items-center gap-3 p-4">
              <span className={`size-5 rounded-full ${p.className}`} aria-hidden />
              <span className="flex-1 text-sm font-semibold">{p.name}</span>
              {linked.has(p.id) ? (
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={unlink.isPending}
                  onClick={() => doUnlink(p.id)}
                >
                  연결 해제
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => startSocial(p.id, 'link', RETURN_TO)}
                >
                  연결하기
                </Button>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-stone-500">
          소셜 계정은 로그인 수단일 뿐이에요. 이름·이메일 같은 정보는 받지 않아요.
        </p>
      </section>

      <TwoFactorSection />

      <section className="mt-8 px-5">
        <Link
          to="/me/devices"
          className="flex items-center rounded-2xl border border-stone-200 p-4 text-sm font-semibold"
        >
          <span className="flex-1">로그인된 기기 관리</span>
          <ChevronRight className="size-4 text-stone-400" />
        </Link>
      </section>

      {pendingUnlink && (
        <ReauthSheet
          onClose={() => setPendingUnlink(undefined)}
          onDone={() => {
            const provider = pendingUnlink
            setPendingUnlink(undefined)
            doUnlink(provider)
          }}
        />
      )}
    </div>
  )
}
