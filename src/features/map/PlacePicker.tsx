import { useState } from 'react'
import { Crosshair, Search } from 'lucide-react'
import { Chip } from '@/components/ui/Chip'
import { TextField } from '@/components/ui/Field'
import type { components } from '@/lib/api/schema'
import { KakaoMap } from './KakaoMap'
import { searchPlaces, type LatLng, type PlaceSearchResult } from './kakao'

export type PlaceValue = components['schemas']['PlaceRequest']
type Campus = components['schemas']['CampusResponse']

/**
 * 만남 장소 고르기 (MP-04): ① 캠퍼스 기본 장소 ② 카카오 장소 검색 ③ 지도에 직접 핀.
 * 어느 쪽이든 저장하는 건 이름·좌표·(있으면) 카카오 장소 ID뿐임.
 */
export function PlacePicker({
  campus,
  value,
  onChange,
}: {
  campus: Campus
  value?: PlaceValue
  onChange: (v: PlaceValue) => void
}) {
  const [mode, setMode] = useState<'preset' | 'search' | 'pin'>('preset')
  const [keyword, setKeyword] = useState('')
  const [results, setResults] = useState<PlaceSearchResult[]>([])
  const [pinName, setPinName] = useState('')
  const [pin, setPin] = useState<LatLng>({ lat: campus.centerLat, lng: campus.centerLng })
  const center = value
    ? { lat: value.lat, lng: value.lng }
    : { lat: campus.centerLat, lng: campus.centerLng }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Chip selected={mode === 'preset'} onClick={() => setMode('preset')}>
          캠퍼스 장소
        </Chip>
        <Chip selected={mode === 'search'} onClick={() => setMode('search')}>
          장소 검색
        </Chip>
        <Chip selected={mode === 'pin'} onClick={() => setMode('pin')}>
          지도에 찍기
        </Chip>
      </div>
      {mode === 'preset' && (
        <div className="flex flex-wrap gap-2">
          {campus.meetingPlaces.map((m) => (
            <Chip
              key={m.id}
              selected={value?.meetingPlaceId === m.id}
              onClick={() =>
                onChange({
                  name: m.name,
                  lat: m.lat,
                  lng: m.lng,
                  source: 'CAMPUS_PRESET',
                  meetingPlaceId: m.id,
                  kakaoPlaceId: null,
                })
              }
            >
              {m.name}
            </Chip>
          ))}
        </div>
      )}
      {mode === 'search' && (
        <>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void searchPlaces(keyword, center).then(setResults)
            }}
          >
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="가게·건물 이름"
              aria-label="장소 검색"
              className="h-11 flex-1 rounded-xl border border-stone-200 px-3 text-[15px]"
            />
            <button
              type="submit"
              aria-label="검색"
              className="flex size-11 items-center justify-center rounded-xl bg-stone-900 text-white"
            >
              <Search className="size-4" />
            </button>
          </form>
          <ul className="flex max-h-48 flex-col overflow-y-auto">
            {results.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="w-full py-2 text-left"
                  onClick={() =>
                    onChange({
                      name: r.name,
                      lat: r.lat,
                      lng: r.lng,
                      source: 'KAKAO_PLACE',
                      meetingPlaceId: null,
                      kakaoPlaceId: r.id,
                    })
                  }
                >
                  <p className="text-sm font-semibold">{r.name}</p>
                  <p className="text-xs text-stone-500">{r.address}</p>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {mode === 'pin' && (
        <>
          <div className="relative">
            <KakaoMap
              center={center}
              level={3}
              onCenterChange={setPin}
              className="h-56 w-full overflow-hidden rounded-2xl"
            />
            <Crosshair className="pointer-events-none absolute top-1/2 left-1/2 size-7 -translate-x-1/2 -translate-y-1/2 text-brand-600" />
          </div>
          <TextField
            label="장소 이름"
            placeholder="예: 학생회관 뒤 벤치"
            value={pinName}
            maxLength={100}
            onChange={(e) => setPinName(e.target.value)}
          />
          <button
            type="button"
            className="h-11 rounded-xl bg-stone-900 text-sm font-semibold text-white disabled:opacity-40"
            disabled={!pinName.trim()}
            onClick={() =>
              onChange({
                name: pinName.trim(),
                lat: pin.lat,
                lng: pin.lng,
                source: 'CUSTOM_PIN',
                meetingPlaceId: null,
                kakaoPlaceId: null,
              })
            }
          >
            이 위치로 정하기
          </button>
        </>
      )}
      {value && (
        <p className="text-sm">
          선택: <strong>{value.name}</strong>
        </p>
      )}
    </div>
  )
}
