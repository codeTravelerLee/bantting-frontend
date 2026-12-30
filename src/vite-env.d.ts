/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** `memory`면 URL을 건드리지 않는 메모리 라우터를 사용 (미리보기 빌드용) */
  readonly VITE_ROUTER_MODE?: 'browser' | 'memory'
  /** 'true'면 브라우저 안 가짜 백엔드로 돎 (src/demo, npm run build:demo) */
  readonly VITE_DEMO?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
