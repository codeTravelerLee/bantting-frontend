import { waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api/problem'
import { renderHookWithQuery } from '@/test/render'
import { useCampuses } from './api'

describe('useCampuses', () => {
  it('캠퍼스와 만남 장소를 불러온다', async () => {
    const { result } = renderHookWithQuery(() => useCampuses('skku'))

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.[0]?.shortName).toBe('명륜')
    expect(result.current.data?.[0]?.meetingPlaces).toHaveLength(1)
  })

  it('없는 학교면 오류 코드를 준다', async () => {
    const { result } = renderHookWithQuery(() => useCampuses('nope'))

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toBeInstanceOf(ApiError)
    expect((result.current.error as ApiError).code).toBe('SCHOOL_NOT_FOUND')
  })
})
