import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { api, unwrap } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'
import { cn } from '@/lib/cn'
import { formatClock } from '@/lib/format'
import { publish, subscribe } from '@/lib/realtime'

type Message = components['schemas']['ChatMessage']
type Page = components['schemas']['ChatPage']

/**
 * 반띵 채팅방 (NT-01). 지난 메시지는 REST 커서로, 새 메시지는 STOMP 토픽으로 받음.
 * 보낼 때 clientMessageId를 붙여 재전송돼도 한 번만 저장되게 함.
 * 부모 높이를 꽉 채움 (메시지 영역만 스크롤, 입력창은 아래 고정).
 */
export function ChatRoom({ postId, myId }: { postId: string; myId: string }) {
  const qc = useQueryClient()
  const key = ['chat', postId]
  const history = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam, signal }) =>
      unwrap(
        api.GET('/api/v1/posts/{postId}/messages', {
          params: { path: { postId }, query: { cursor: pageParam } },
          signal,
        }),
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  })
  const [text, setText] = useState('')
  const bottom = useRef<HTMLDivElement>(null)

  // 새 메시지를 첫 페이지 맨 앞에 끼워 넣음 (같은 id는 무시 — REST 응답과 STOMP가 겹칠 수 있음)
  useEffect(() => {
    return subscribe<Message>(`/topic/posts/${postId}`, (m) => {
      qc.setQueryData<InfiniteData<Page>>(key, (data) => {
        if (!data || data.pages.some((p) => p.items.some((i) => i.id === m.id))) return data
        const [first, ...rest] = data.pages
        return { ...data, pages: [{ ...first!, items: [m, ...first!.items] }, ...rest] }
      })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId, qc])

  const messages = [...(history.data?.pages.flatMap((p) => p.items) ?? [])].reverse()
  const lastId = messages.at(-1)?.id

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'end' })
    if (lastId)
      void api
        .PUT('/api/v1/posts/{postId}/messages/read', {
          params: { path: { postId } },
          body: { lastReadMessageId: lastId },
        })
        .then(() => qc.invalidateQueries({ queryKey: ['chats'] }))
  }, [lastId, postId, qc])

  const send = (event: FormEvent) => {
    event.preventDefault()
    const content = text.trim()
    if (!content) return
    const body = { content, clientMessageId: crypto.randomUUID() }
    // 웹소켓이 안 붙어 있으면 REST로 보냄
    if (!publish(`/app/posts/${postId}/messages`, body)) {
      void api
        .POST('/api/v1/posts/{postId}/messages', { params: { path: { postId } }, body })
        .then(() => qc.invalidateQueries({ queryKey: key }))
    }
    setText('')
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-3">
        {history.hasNextPage && (
          <button
            type="button"
            className="text-xs text-stone-400"
            onClick={() => history.fetchNextPage()}
          >
            이전 메시지
          </button>
        )}
        {messages.map((m) =>
          m.type === 'SYSTEM' ? (
            <p
              key={m.id}
              className="self-center rounded-full bg-stone-100 px-3 py-1 text-xs text-stone-500"
            >
              {m.content}
            </p>
          ) : (
            <div
              key={m.id}
              className={cn(
                'flex max-w-[80%] flex-col',
                m.sender?.id === myId ? 'items-end self-end' : 'self-start',
              )}
            >
              {m.sender?.id !== myId && (
                <span className="text-xs text-stone-500">{m.sender?.nickname}</span>
              )}
              <p
                className={cn(
                  'rounded-2xl px-3 py-2 text-sm',
                  m.sender?.id === myId ? 'bg-brand-500 text-white' : 'bg-stone-100',
                )}
              >
                {m.content}
              </p>
              <span className="text-[10px] text-stone-400">{formatClock(m.createdAt)}</span>
            </div>
          ),
        )}
        <div ref={bottom} />
      </div>
      <form
        onSubmit={send}
        className="flex items-center gap-2 border-t border-stone-100 bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          placeholder="메시지 보내기"
          aria-label="메시지"
          className="h-11 flex-1 rounded-xl bg-stone-100 px-3 text-[16px] outline-none"
        />
        <button
          type="submit"
          aria-label="보내기"
          className="flex size-11 items-center justify-center rounded-xl bg-brand-500 text-white"
        >
          <Send className="size-4" />
        </button>
      </form>
    </section>
  )
}
