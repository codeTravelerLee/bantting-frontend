import { Clock, MapPin, Users } from 'lucide-react'
import { Link } from 'react-router'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { formatRemaining } from '@/lib/format'
import type { PostSummary } from '../api'
import { CATEGORY_META } from '../constants'
import { headlineOf, progressOf, toCategoryId } from '../model'
import { CategoryBadge, StatusBadge } from './PostBadges'

export function PostCard({ post }: { post: PostSummary }) {
  const meta = CATEGORY_META[toCategoryId(post.category)]
  const progress = progressOf(post)
  return (
    <Link
      to={`/posts/${post.id}`}
      className="block rounded-2xl border border-stone-200 bg-white p-4 transition-colors hover:border-stone-300"
    >
      <div className="flex items-center gap-1.5">
        <CategoryBadge category={post.category} />
        <StatusBadge post={post} />
        <span className="ml-auto flex items-center gap-1 text-xs text-stone-500">
          <Clock className="size-3.5" />
          {post.status === 'OPEN' ? formatRemaining(post.deadlineAt) : ''}
        </span>
      </div>
      <div className="mt-2 flex gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-1 text-[16px] font-bold">{post.title}</h3>
          <p className="mt-0.5 line-clamp-1 text-sm text-stone-600">{headlineOf(post)}</p>
        </div>
        {post.thumbnail && (
          <img
            src={post.thumbnail.url}
            alt=""
            loading="lazy"
            className="size-12 shrink-0 rounded-lg bg-stone-100 object-cover"
          />
        )}
      </div>
      <ProgressBar
        className="mt-3"
        ratio={progress.ratio}
        barClassName={meta.tone.bar}
        label={progress.label}
      />
      <div className="mt-2 flex items-center gap-3 text-xs text-stone-500">
        <span className="flex min-w-0 items-center gap-1">
          <MapPin className="size-3.5 shrink-0" />
          <span className="truncate">{post.place.name}</span>
        </span>
        <span className="flex items-center gap-1">
          <Users className="size-3.5" />
          {post.participantCount}
          {post.capacity ? `/${post.capacity}` : ''}명
        </span>
        <span className="ml-auto truncate">{post.author.nickname}</span>
      </div>
    </Link>
  )
}
