import { useState } from 'react'
import type { PostImage } from './api'

/** 상세 화면 사진: 가로로 넘기는 띠 + 누르면 크게. */
export function ImageGallery({ images }: { images: PostImage[] }) {
  const [open, setOpen] = useState<number | null>(null)
  if (images.length === 0) return null
  return (
    <>
      <ul className="-mx-5 flex snap-x snap-mandatory gap-2 overflow-x-auto px-5 pb-1">
        {images.map((img, i) => (
          <li key={img.key} className="w-4/5 shrink-0 snap-center first:w-full first:last:w-full">
            <button type="button" className="block w-full" onClick={() => setOpen(i)}>
              <img
                src={img.url}
                width={img.width}
                height={img.height}
                alt={`사진 ${i + 1}/${images.length}`}
                className="aspect-[4/3] w-full rounded-2xl bg-stone-100 object-cover"
                loading={i === 0 ? 'eager' : 'lazy'}
              />
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="사진 크게 보기"
          className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4"
          onClick={() => setOpen(null)}
        >
          <img
            src={images[open].url}
            alt={`사진 ${open + 1}/${images.length}`}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}
    </>
  )
}
