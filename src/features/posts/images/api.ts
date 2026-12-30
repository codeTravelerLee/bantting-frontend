import { api, unwrap } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import { prepareImage } from './resize'

export type PostImage = components['schemas']['Image']
export const MAX_IMAGES = 5

/** 글쓰기 화면에서 고른 사진 한 장. 올리는 중엔 key가 없음. */
export interface PickedImage {
  id: string
  key?: string
  previewUrl: string
  uploading: boolean
}

export const fromExisting = (images: PostImage[]): PickedImage[] =>
  images.map((i) => ({ id: i.key, key: i.key, previewUrl: i.url, uploading: false }))

/**
 * 1) 서버에서 업로드 주소 받기 → 2) 스토리지에 직접 PUT → 3) key를 글 요청에 넣음.
 * PUT은 우리 API가 아니라 스토리지로 가므로 openapi-fetch(쿠키·CSRF 붙임)를 쓰지 않고 맨 fetch로 보냄.
 */
export async function uploadPostImage(file: File, signal?: AbortSignal) {
  const image = await prepareImage(file)
  const target = await unwrap(
    api.POST('/api/v1/uploads/post-images', {
      body: {
        contentType: image.contentType,
        size: image.blob.size,
        width: image.width,
        height: image.height,
      },
      signal,
    }),
  )
  const res = await fetch(target.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': image.contentType },
    body: image.blob,
    credentials: 'omit',
    signal,
  })
  if (!res.ok) throw new Error('사진을 올리지 못했어요. 다시 시도해 주세요.')
  return { key: target.key, width: image.width, height: image.height, blob: image.blob }
}
