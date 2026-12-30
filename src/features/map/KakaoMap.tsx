import { useEffect, useRef, useState } from 'react'
import { MapPinOff } from 'lucide-react'
import { cn } from '@/lib/cn'
import { loadKakaoMaps, type LatLng } from './kakao'

export interface MapMarker extends LatLng {
  id: string
  title: string
}

interface Props {
  center: LatLng
  level?: number
  markers?: MapMarker[]
  onMarkerClick?: (id: string) => void
  /** 지도를 움직일 때마다 (조금 늦춰서) 화면 범위를 알려줌 → 범위 안 글 조회 */
  onBoundsChange?: (bounds: { south: number; north: number; west: number; east: number }) => void
  /** 핀 고르기 모드: 지도 가운데가 선택 위치. 움직임이 멈추면 알려줌 */
  onCenterChange?: (center: LatLng) => void
  className?: string
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function KakaoMap({
  center,
  level = 4,
  markers = [],
  onMarkerClick,
  onBoundsChange,
  onCenterChange,
  className,
}: Props) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<any>(null)
  const clusterer = useRef<any>(null)
  const [error, setError] = useState<string>()
  const callbacks = useRef({ onMarkerClick, onBoundsChange, onCenterChange })
  useEffect(() => {
    callbacks.current = { onMarkerClick, onBoundsChange, onCenterChange }
  })

  useEffect(() => {
    let cancelled = false
    loadKakaoMaps()
      .then((kakao) => {
        if (cancelled || !container.current) return
        const m = new kakao.maps.Map(container.current, {
          center: new kakao.maps.LatLng(center.lat, center.lng),
          level,
        })
        map.current = m
        clusterer.current = new kakao.maps.MarkerClusterer({
          map: m,
          averageCenter: true,
          minLevel: 5,
        })
        let timer: ReturnType<typeof setTimeout> | undefined
        const emit = () => {
          clearTimeout(timer)
          timer = setTimeout(() => {
            const b = m.getBounds()
            callbacks.current.onBoundsChange?.({
              south: b.getSouthWest().getLat(),
              west: b.getSouthWest().getLng(),
              north: b.getNorthEast().getLat(),
              east: b.getNorthEast().getLng(),
            })
            const c = m.getCenter()
            callbacks.current.onCenterChange?.({ lat: c.getLat(), lng: c.getLng() })
          }, 300)
        }
        kakao.maps.event.addListener(m, 'idle', emit)
        emit()
      })
      .catch((e: Error) => setError(e.message))
    return () => {
      cancelled = true
    }
    // 지도는 한 번만 만듦. 중심 이동은 아래 효과가 처리함.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const kakao = window.kakao
    if (!map.current || !kakao) return
    map.current.setCenter(new kakao.maps.LatLng(center.lat, center.lng))
  }, [center.lat, center.lng])

  useEffect(() => {
    const kakao = window.kakao
    if (!clusterer.current || !kakao) return
    clusterer.current.clear()
    clusterer.current.addMarkers(
      markers.map((mk) => {
        const marker = new kakao.maps.Marker({
          position: new kakao.maps.LatLng(mk.lat, mk.lng),
          title: mk.title,
        })
        kakao.maps.event.addListener(marker, 'click', () =>
          callbacks.current.onMarkerClick?.(mk.id),
        )
        return marker
      }),
    )
  }, [markers])

  if (error) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-2 bg-stone-100 text-sm text-stone-500',
          className,
        )}
      >
        <MapPinOff className="size-6" />
        {error}
      </div>
    )
  }
  return (
    <div
      ref={container}
      className={cn('bg-stone-100', className)}
      role="application"
      aria-label="지도"
    />
  )
}
