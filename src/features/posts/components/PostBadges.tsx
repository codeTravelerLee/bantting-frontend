import { Badge } from '@/components/ui/Badge'
import { cn } from '@/lib/cn'
import type { Category, PostSummary } from '../api'
import { CATEGORY_META } from '../constants'
import { STATUS_LABEL, toCategoryId } from '../model'

export function CategoryBadge({ category }: { category: Category }) {
  const meta = CATEGORY_META[toCategoryId(category)]
  return <Badge className={meta.tone.badge}>{meta.shortName}</Badge>
}

const STATUS_CLASS: Record<PostSummary['status'], string> = {
  OPEN: 'bg-stone-900 text-white',
  CLOSED: 'bg-amber-100 text-amber-800',
  DONE: 'bg-stone-100 text-stone-500',
  CANCELLED: 'bg-stone-100 text-stone-400 line-through',
}

export function StatusBadge({ post }: { post: Pick<PostSummary, 'status' | 'category'> }) {
  const label =
    post.status === 'CLOSED' && post.category === 'MEAL' ? '모집 마감' : STATUS_LABEL[post.status]
  return <Badge className={cn(STATUS_CLASS[post.status])}>{label}</Badge>
}
