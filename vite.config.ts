/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // `artifact` 모드: 미리보기 공유용으로 HTML 한 파일에 모두 인라인 (프로토타입 시절 유산)
  const isArtifact = mode === 'artifact'

  return {
    plugins: [
      react(),
      tailwindcss(),
      ...(isArtifact
        ? [
            viteSingleFile(),
            // 미리보기 페이지엔 런타임 config.js가 없음 (기본값 사용)
            {
              name: 'drop-runtime-config',
              transformIndexHtml: (html: string) =>
                html.replace(/\s*<script src="\/config\.js"><\/script>/, ''),
            },
          ]
        : [
            // 설치 + 정적 자원 캐시만 (FE-09). API 응답은 캐시하지 않음.
            VitePWA({
              registerType: 'autoUpdate',
              injectRegister: 'script-defer',
              manifest: {
                name: '반띵',
                short_name: '반띵',
                description: '우리 학교 인증된 사람끼리 배달, 구독, 공구, 한 끼를 반띵해요.',
                lang: 'ko',
                theme_color: '#ff6b3d',
                background_color: '#ffffff',
                display: 'standalone',
                start_url: '/',
                icons: [
                  { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
                ],
              },
              workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
                globIgnores: ['config.js'],
                navigateFallbackDenylist: [/^\/api\//, /^\/ws/],
                runtimeCaching: [],
              },
            }),
          ]),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      // 로컬 백엔드로 프록시해서 운영과 같은 "같은 오리진" 구조를 만듦 (AU-13)
      proxy: {
        '/api': { target: 'http://localhost:8080', changeOrigin: false },
        '/ws': { target: 'ws://localhost:8080', ws: true },
      },
    },
    build: isArtifact ? { outDir: 'dist-artifact' } : undefined,
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      // e2e/는 Playwright가 돌림
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
    },
  }
})
