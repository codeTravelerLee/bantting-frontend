import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '@/components/ui/toast/ToastContext'
import { postQueries } from '@/features/posts/api'
import { subscribe } from '@/lib/realtime'
import { notificationQueries, type Notification } from './api'

/**
 * 로그인한 동안 내 알림 큐(/user/queue/notifications)를 들음. 새 알림이 오면 토스트를 띄우고,
 * 알림함·관련 글 데이터를 다시 읽음 (참여·입금 확인이 다른 사람 화면에도 바로 반영되도록).
 */
export function useRealtimeNotifications(enabled: boolean) {
  const qc = useQueryClient()
  const showToast = useToast()
  useEffect(() => {
    if (!enabled) return
    return subscribe<Notification>('/user/queue/notifications', (n) => {
      showToast(n.message)
      void qc.invalidateQueries({ queryKey: notificationQueries.all })
      void qc.invalidateQueries({ queryKey: postQueries.all })
    })
  }, [enabled, qc, showToast])
}
