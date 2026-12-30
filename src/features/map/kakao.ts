import { config } from '@/lib/config'

/* 카카오 지도 SDK의 우리가 쓰는 부분만 타입으로 적음 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export interface LatLng {
  lat: number
  lng: number
}

declare global {
  interface Window {
    kakao?: any
  }
}

let loading: Promise<any> | undefined

/**
 * SDK는 처음 지도를 그릴 때 한 번만 불러옴 (MP-01). 키는 런타임 config.js에서 — 도메인 제한이 걸린 공개 키.
 * services(장소 검색), clusterer(마커 묶기) 라이브러리를 같이 받음.
 */
export function loadKakaoMaps(): Promise<any> {
  if (window.kakao?.maps?.LatLng) return Promise.resolve(window.kakao)
  if (loading) return loading
  if (import.meta.env.VITE_DEMO === 'true')
    return Promise.reject(new Error('데모에서는 카카오 지도를 불러오지 않아요.'))
  if (!config.kakaoJsKey) return Promise.reject(new Error('카카오 지도 키가 설정되지 않았어요.'))
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${config.kakaoJsKey}&autoload=false&libraries=services,clusterer`
    script.async = true
    script.onload = () => window.kakao.maps.load(() => resolve(window.kakao))
    script.onerror = () => {
      loading = undefined
      reject(new Error('카카오 지도를 불러오지 못했어요.'))
    }
    document.head.appendChild(script)
  })
  return loading
}

export interface PlaceSearchResult {
  id: string
  name: string
  address: string
  lat: number
  lng: number
}

/**
 * 키워드 장소 검색. 결과는 화면에 고르는 용도로만 쓰고 저장하지 않음 (카카오 약관, MP-04).
 * 사용자가 고르면 이름·좌표·장소 ID만 우리 서버로 보냄.
 */
export async function searchPlaces(keyword: string, near?: LatLng): Promise<PlaceSearchResult[]> {
  const kakao = await loadKakaoMaps()
  const places = new kakao.maps.services.Places()
  return new Promise((resolve) => {
    places.keywordSearch(
      keyword,
      (data: any[], status: string) => {
        if (status !== kakao.maps.services.Status.OK) return resolve([])
        resolve(
          data.slice(0, 10).map((d) => ({
            id: d.id,
            name: d.place_name,
            address: d.road_address_name || d.address_name,
            lat: Number(d.y),
            lng: Number(d.x),
          })),
        )
      },
      near ? { location: new kakao.maps.LatLng(near.lat, near.lng), radius: 3000 } : undefined,
    )
  })
}
