/**
 * 올리기 전에 브라우저에서 줄임: 긴 변 1600px, WebP(안 되면 JPEG) 85%.
 * 캔버스에 다시 그려 저장하므로 EXIF(촬영 위치 GPS 포함)가 전부 사라짐 — 개인정보 보호가 주 목적임.
 */
export const MAX_EDGE = 1600
const QUALITY = 0.85

export interface PreparedImage {
  blob: Blob
  width: number
  height: number
  contentType: 'image/webp' | 'image/jpeg'
}

export function fitWithin(width: number, height: number, max = MAX_EDGE) {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  if (!file.type.startsWith('image/')) throw new Error('사진 파일만 올릴 수 있어요.')
  // from-image: 세로로 찍은 사진이 눕지 않게 EXIF 방향을 반영해서 그림
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const size = fitWithin(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('사진을 처리하지 못했어요.')
  ctx.drawImage(bitmap, 0, 0, size.width, size.height)
  bitmap.close()

  const webp = await toBlob(canvas, 'image/webp')
  // 사파리 일부 버전은 WebP 인코딩을 못 해서 PNG로 돌려줌 → JPEG로
  if (webp && webp.type === 'image/webp') return { blob: webp, ...size, contentType: 'image/webp' }
  const jpeg = await toBlob(canvas, 'image/jpeg')
  if (!jpeg) throw new Error('사진을 처리하지 못했어요.')
  return { blob: jpeg, ...size, contentType: 'image/jpeg' }
}

function toBlob(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY))
}
