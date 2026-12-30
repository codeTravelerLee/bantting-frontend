import { ImagePlus, Loader2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useToast } from '@/components/ui/toast/ToastContext'
import { ApiError } from '@/lib/api/problem'
import { MAX_IMAGES, uploadPostImage, type PickedImage } from './api'

let seq = 0

/** 고르는 즉시 올림 — 글쓰기 버튼을 누를 때는 이미 key만 보내면 되게. */
export function ImagePicker({
  value,
  onChange,
}: {
  value: PickedImage[]
  onChange: (next: (prev: PickedImage[]) => PickedImage[]) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const showToast = useToast()
  const [ownedUrls] = useState(() => new Set<string>())

  // 직접 만든 미리보기 blob: URL은 화면을 떠날 때 해제함
  useEffect(() => () => ownedUrls.forEach((u) => URL.revokeObjectURL(u)), [ownedUrls])

  const pick = (files: FileList | null) => {
    if (!files) return
    const room = MAX_IMAGES - value.length
    const chosen = Array.from(files).slice(0, room)
    if (files.length > room) showToast(`사진은 ${MAX_IMAGES}장까지 올릴 수 있어요.`)
    for (const file of chosen) {
      const id = `new-${++seq}`
      const previewUrl = URL.createObjectURL(file)
      ownedUrls.add(previewUrl)
      onChange((prev) => [...prev, { id, previewUrl, uploading: true }])
      uploadPostImage(file)
        .then(({ key }) =>
          onChange((prev) => prev.map((p) => (p.id === id ? { ...p, key, uploading: false } : p))),
        )
        .catch((err: unknown) => {
          onChange((prev) => prev.filter((p) => p.id !== id))
          showToast(
            err instanceof ApiError || err instanceof Error
              ? err.message
              : '사진을 올리지 못했어요.',
          )
        })
    }
    if (input.current) input.current.value = ''
  }

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-stone-700">
        사진 (선택, {value.length}/{MAX_IMAGES})
      </legend>
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {value.map((img, index) => (
          <li
            key={img.id}
            className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-stone-100"
          >
            <img
              src={img.previewUrl}
              alt={`첨부 사진 ${index + 1}`}
              className="size-full object-cover"
            />
            {img.uploading && (
              <span
                className="absolute inset-0 grid place-items-center bg-black/40"
                aria-label="올리는 중"
              >
                <Loader2 className="size-5 animate-spin text-white" />
              </span>
            )}
            {index === 0 && !img.uploading && (
              <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[10px] text-white">
                대표
              </span>
            )}
            <button
              type="button"
              onClick={() => onChange((prev) => prev.filter((p) => p.id !== img.id))}
              className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-black/60 text-white"
              aria-label={`사진 ${index + 1} 빼기`}
            >
              <X className="size-3" />
            </button>
          </li>
        ))}
        {value.length < MAX_IMAGES && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="grid size-20 place-items-center rounded-xl border border-dashed border-stone-300 text-stone-400"
              aria-label="사진 추가"
            >
              <ImagePlus className="size-6" />
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        // HEIC를 안 넣어야 iOS가 고를 때 JPEG로 바꿔 줌
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        data-testid="image-input"
        onChange={(ev) => pick(ev.target.files)}
      />
      <p className="mt-1.5 text-xs text-stone-500">
        첫 번째 사진이 목록에 보여요. 사진 속 위치 정보는 올리기 전에 지워요.
      </p>
    </fieldset>
  )
}
