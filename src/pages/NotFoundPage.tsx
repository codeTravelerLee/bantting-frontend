import { Link } from 'react-router'
import { buttonStyles } from '@/components/ui/buttonStyles'
import { EmptyState } from '@/components/ui/EmptyState'

export function NotFoundPage({ message = '페이지를 찾을 수 없어요.' }: { message?: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <EmptyState
        title={message}
        action={
          <Link to="/" replace className={buttonStyles({ variant: 'secondary' })}>
            홈으로
          </Link>
        }
      />
    </div>
  )
}
