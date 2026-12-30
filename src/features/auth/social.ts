/** 소셜 로그인은 fetch가 아니라 브라우저 이동임 (제공자 로그인 화면을 거쳐 돌아와야 해서). */
export type SocialProviderId = 'google' | 'kakao'
export type SocialIntent = 'login' | 'link' | 'reauth'

export const SOCIAL_PROVIDERS: { id: SocialProviderId; name: string; className: string }[] = [
  { id: 'kakao', name: '카카오', className: 'bg-[#FEE500] text-[#191919] hover:bg-[#F5DC00]' },
  {
    id: 'google',
    name: '구글',
    className: 'border border-stone-300 bg-white text-stone-800 hover:bg-stone-50',
  },
]

export function providerName(id: string) {
  return SOCIAL_PROVIDERS.find((p) => p.id === id.toLowerCase())?.name ?? id
}

export function startSocial(
  provider: SocialProviderId,
  intent: SocialIntent,
  returnTo: string,
  rememberMe = true,
) {
  const params = new URLSearchParams({ intent, returnTo, rememberMe: String(rememberMe) })
  window.location.assign(`/api/v1/auth/oauth2/${provider}/start?${params}`)
}

/** 리다이렉트로 돌아올 때 붙는 ?socialError=CODE 를 사람이 읽을 문장으로 */
export const SOCIAL_ERROR_MESSAGES: Record<string, string> = {
  SOCIAL_LOGIN_FAILED: '소셜 로그인에 실패했어요. 다시 시도해 주세요.',
  SOCIAL_ALREADY_LINKED: '이 소셜 계정은 이미 다른 반띵 계정에 연결돼 있어요.',
  SOCIAL_ACCOUNT_MISMATCH: '연결해 둔 소셜 계정으로 확인해 주세요.',
  MEMBER_BANNED: '이용이 제한된 계정이에요.',
}
