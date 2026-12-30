import { Chip } from '@/components/ui/Chip'
import { CATEGORY_META, CATEGORY_ORDER } from '../constants'
import type { CategoryId } from '../types'

interface CategoryFilterProps {
  value: CategoryId | 'all'
  onChange: (value: CategoryId | 'all') => void
}

export function CategoryFilter({ value, onChange }: CategoryFilterProps) {
  return (
    <div
      className="-mx-5 scrollbar-none flex gap-2 overflow-x-auto px-5"
      role="group"
      aria-label="카테고리"
    >
      <Chip selected={value === 'all'} onClick={() => onChange('all')}>
        전체
      </Chip>
      {CATEGORY_ORDER.map((id) => {
        const meta = CATEGORY_META[id]
        const Icon = meta.icon
        return (
          <Chip key={id} selected={value === id} onClick={() => onChange(id)}>
            <Icon className="size-4" />
            {meta.name}
          </Chip>
        )
      })}
    </div>
  )
}
