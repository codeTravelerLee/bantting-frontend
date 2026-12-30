import { useMemo, useState } from 'react'
import { List, Map as MapIcon, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { EmptyState } from '@/components/ui/EmptyState'
import { Logo } from '@/components/ui/Logo'
import { useMe } from '@/features/auth/api'
import { KakaoMap } from '@/features/map/KakaoMap'
import {
  useFeed,
  useMapPosts,
  usePostSearch,
  type Bounds,
  type FeedSort,
} from '@/features/posts/api'
import { CategoryFilter } from '@/features/posts/components/CategoryFilter'
import { PostCard } from '@/features/posts/components/PostCard'
import { toCategory } from '@/features/posts/model'
import type { CategoryId } from '@/features/posts/types'
import { useCampuses } from '@/features/schools/api'
import { cn } from '@/lib/cn'

export function HomePage() {
  const { data: me } = useMe()
  const [category, setCategory] = useState<CategoryId | 'all'>('all')
  const [sort, setSort] = useState<FeedSort>('DEADLINE')
  const [view, setView] = useState<'list' | 'map'>('list')
  const [query, setQuery] = useState('')
  const searching = query.trim().length >= 2

  return (
    <div>
      <header className="sticky top-0 z-30 border-b border-stone-100 bg-white/95 px-5 pt-3 pb-3 backdrop-blur">
        <div className="flex h-10 items-center justify-between">
          <Logo />
          <div className="flex items-center gap-1">
            <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-600">
              {me?.school.schoolName} {me?.school.campusShortName}
            </span>
          </div>
        </div>
        <label className="mt-3 flex h-11 items-center gap-2 rounded-xl bg-stone-100 px-3">
          <Search className="size-4 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="치킨, 넷플릭스, 과잠…"
            className="flex-1 bg-transparent text-[15px] outline-none"
            aria-label="반띵 검색"
          />
          {query && (
            <button type="button" aria-label="검색어 지우기" onClick={() => setQuery('')}>
              <X className="size-4 text-stone-400" />
            </button>
          )}
        </label>
        {!searching && (
          <div className="mt-3">
            <CategoryFilter value={category} onChange={setCategory} />
          </div>
        )}
      </header>

      {searching ? (
        <SearchResults query={query} />
      ) : (
        <>
          <div className="flex items-center justify-between px-5 pt-4">
            <div className="flex gap-3 text-sm">
              {(['DEADLINE', 'LATEST'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSort(s)}
                  className={cn('font-semibold', sort === s ? 'text-stone-900' : 'text-stone-400')}
                >
                  {s === 'DEADLINE' ? '마감 임박순' : '최신순'}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setView(view === 'list' ? 'map' : 'list')}
              className="flex items-center gap-1 rounded-full border border-stone-200 px-3 py-1.5 text-sm font-semibold"
            >
              {view === 'list' ? <MapIcon className="size-4" /> : <List className="size-4" />}
              {view === 'list' ? '지도로 보기' : '목록으로 보기'}
            </button>
          </div>
          {view === 'list' ? (
            <Feed category={category === 'all' ? undefined : toCategory(category)} sort={sort} />
          ) : (
            <MapView />
          )}
        </>
      )}
    </div>
  )
}

function Feed({
  category,
  sort,
}: {
  category: ReturnType<typeof toCategory> | undefined
  sort: FeedSort
}) {
  const feed = useFeed(category, sort)
  const posts = feed.data?.pages.flatMap((p) => p.items) ?? []
  if (feed.isPending) return <p className="p-10 text-center text-sm text-stone-400">불러오는 중…</p>
  if (posts.length === 0) {
    return (
      <div className="px-5 pt-10">
        <EmptyState
          title="아직 열린 반띵이 없어요"
          description="첫 반띵을 열어 보세요. 아래 + 버튼으로 시작해요."
        />
      </div>
    )
  }
  return (
    <ul className="flex flex-col gap-3 px-5 pt-3">
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard post={post} />
        </li>
      ))}
      {feed.hasNextPage && (
        <li>
          <button
            type="button"
            onClick={() => feed.fetchNextPage()}
            disabled={feed.isFetchingNextPage}
            className="w-full rounded-xl py-3 text-sm font-semibold text-stone-500"
          >
            {feed.isFetchingNextPage ? '불러오는 중…' : '더 보기'}
          </button>
        </li>
      )}
    </ul>
  )
}

function SearchResults({ query }: { query: string }) {
  const search = usePostSearch(query.trim())
  const posts = search.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <ul className="flex flex-col gap-3 px-5 pt-4">
      {search.isFetched && posts.length === 0 && (
        <EmptyState
          title="검색 결과가 없어요"
          description="다른 단어로 찾아보거나 직접 반띵을 열어 보세요."
        />
      )}
      {posts.map((post) => (
        <li key={post.id}>
          <PostCard post={post} />
        </li>
      ))}
    </ul>
  )
}

/** 지도 보기 (MP-03): 화면 범위가 바뀔 때마다 그 안의 모집 중 글을 마커로 */
function MapView() {
  const { data: me } = useMe()
  const campuses = useCampuses(me?.school.schoolCode ?? '')
  const campus = campuses.data?.find((c) => c.code === me?.school.campusCode)
  const [bounds, setBounds] = useState<Bounds>()
  const posts = useMapPosts(bounds)
  const navigate = useNavigate()
  const markers = useMemo(
    () =>
      (posts.data ?? []).map((p) => ({
        id: p.id,
        lat: p.place.lat,
        lng: p.place.lng,
        title: p.title,
      })),
    [posts.data],
  )
  if (!campus) return null
  return (
    <div className="px-5 pt-3">
      <KakaoMap
        center={{ lat: campus.centerLat, lng: campus.centerLng }}
        markers={markers}
        onBoundsChange={setBounds}
        onMarkerClick={(id) => navigate(`/posts/${id}`)}
        className="h-[60dvh] w-full overflow-hidden rounded-2xl"
      />
      <p className="mt-2 text-xs text-stone-500">
        지도에 보이는 범위의 모집 중 반띵 {posts.data?.length ?? 0}개
      </p>
    </div>
  )
}
