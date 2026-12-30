import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithProviders } from '@/test/render'
import { server } from '@/test/server'
import type { PickedImage } from './api'
import { ImagePicker } from './ImagePicker'
import { fitWithin } from './resize'

// jsdom엔 캔버스·createImageBitmap이 없음 → 줄이기 단계만 가짜로
vi.mock('./resize', async (original) => ({
  ...(await original<typeof import('./resize')>()),
  prepareImage: vi.fn(async () => ({
    blob: new Blob(['x'], { type: 'image/webp' }),
    width: 1600,
    height: 1200,
    contentType: 'image/webp',
  })),
}))

const STORAGE = 'http://storage.test/bantting-local/posts/2026/12/a.webp'

function Harness({ onKeys }: { onKeys: (keys: (string | undefined)[]) => void }) {
  const [images, setImages] = useState<PickedImage[]>([])
  onKeys(images.map((i) => i.key))
  return <ImagePicker value={images} onChange={setImages} />
}

describe('fitWithin', () => {
  it('긴 변을 1600으로 맞추고 작은 사진은 키우지 않는다', () => {
    expect(fitWithin(4032, 3024)).toEqual({ width: 1600, height: 1200 })
    expect(fitWithin(3024, 4032)).toEqual({ width: 1200, height: 1600 })
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 })
  })
})

describe('사진 올리기', () => {
  it('주소를 받아 스토리지에 직접 PUT하고 key를 남긴다', async () => {
    let uploadBody: unknown
    let putType: string | null = null
    server.use(
      http.post('*/api/v1/uploads/post-images', async ({ request }) => {
        uploadBody = await request.json()
        return HttpResponse.json({
          key: 'posts/2026/12/a.webp',
          uploadUrl: `${STORAGE}?X-Amz-Signature=abc`,
          expiresAt: '2026-12-05T00:05:00Z',
        })
      }),
      http.put(STORAGE, ({ request }) => {
        putType = request.headers.get('content-type')
        return new HttpResponse(null, { status: 200 })
      }),
    )
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
    let keys: (string | undefined)[] = []
    renderWithProviders(<Harness onKeys={(k) => (keys = k)} />)

    await userEvent.upload(
      screen.getByTestId('image-input'),
      new File(['raw'], 'photo.jpg', { type: 'image/jpeg' }),
    )

    await waitFor(() => expect(keys).toEqual(['posts/2026/12/a.webp']))
    expect(uploadBody).toEqual({ contentType: 'image/webp', size: 1, width: 1600, height: 1200 })
    expect(putType).toBe('image/webp')
    expect(screen.getByText('대표')).toBeInTheDocument()
  })

  it('스토리지가 거절하면 그 사진은 빠지고 알려 준다', async () => {
    server.use(
      http.post('*/api/v1/uploads/post-images', () =>
        HttpResponse.json({ key: 'k', uploadUrl: STORAGE, expiresAt: '2026-12-05T00:05:00Z' }),
      ),
      http.put(STORAGE, () => new HttpResponse(null, { status: 403 })),
    )
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    let keys: (string | undefined)[] = []
    renderWithProviders(<Harness onKeys={(k) => (keys = k)} />)

    await userEvent.upload(
      screen.getByTestId('image-input'),
      new File(['raw'], 'a.png', { type: 'image/png' }),
    )

    expect(
      await screen.findByText('사진을 올리지 못했어요. 다시 시도해 주세요.'),
    ).toBeInTheDocument()
    expect(keys).toEqual([])
  })
})
