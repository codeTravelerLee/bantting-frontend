export interface RuntimeConfig {
  env: 'local' | 'qa' | 'prod'
  /** 같은 오리진이면 빈 문자열. API는 `/api`로 시작함. */
  apiBaseUrl: string
  /** 카카오 지도 JavaScript 키. 도메인 제한으로 보호되는 공개 키임. */
  kakaoJsKey: string
}

declare global {
  interface Window {
    __BANTTING_CONFIG__?: Partial<RuntimeConfig>
  }
}

const defaults: RuntimeConfig = { env: 'local', apiBaseUrl: '', kakaoJsKey: '' }

export const config: RuntimeConfig = { ...defaults, ...window.__BANTTING_CONFIG__ }
