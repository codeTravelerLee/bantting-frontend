import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ME_QUERY_KEY } from '@/features/auth/api'
import { api, unwrap } from '@/lib/api/client'
import type { components } from '@/lib/api/schema'

export type PaymentMethod = components['schemas']['PaymentMethod']

export const usePaymentMethods = () =>
  useQuery({
    queryKey: ['account', 'paymentMethods'],
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/me/payment-methods', { signal })),
  })
export const useBlocks = () =>
  useQuery({
    queryKey: ['account', 'blocks'],
    queryFn: ({ signal }) => unwrap(api.GET('/api/v1/me/blocks', { signal })),
  })
export const useProfile = (memberId: string) =>
  useQuery({
    queryKey: ['members', memberId],
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/members/{memberId}', { params: { path: { memberId } }, signal })),
  })
export const useMemberReviews = (memberId: string) =>
  useQuery({
    queryKey: ['members', memberId, 'reviews'],
    queryFn: ({ signal }) =>
      unwrap(
        api.GET('/api/v1/members/{memberId}/reviews', { params: { path: { memberId } }, signal }),
      ),
  })

export function useAccountActions() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['account'] })
  return {
    updateProfile: useMutation({
      mutationFn: (body: components['schemas']['ProfileUpdateRequest']) =>
        unwrap(api.PATCH('/api/v1/me', { body })),
      onSuccess: (me) => qc.setQueryData(ME_QUERY_KEY, me),
    }),
    savePaymentMethod: useMutation({
      mutationFn: ({ type, value }: { type: 'kakaopay' | 'toss'; value: string }) =>
        unwrap(
          api.PUT('/api/v1/me/payment-methods/{type}', {
            params: { path: { type } },
            body: { value, ownerConfirmed: true },
          }),
        ),
      onSuccess: refresh,
    }),
    deletePaymentMethod: useMutation({
      mutationFn: (type: 'kakaopay' | 'toss') =>
        unwrap(api.DELETE('/api/v1/me/payment-methods/{type}', { params: { path: { type } } })),
      onSuccess: refresh,
    }),
    unblock: useMutation({
      mutationFn: (memberId: string) =>
        unwrap(api.DELETE('/api/v1/me/blocks/{memberId}', { params: { path: { memberId } } })),
      onSuccess: refresh,
    }),
    changePassword: useMutation({
      mutationFn: (newPassword: string) =>
        unwrap(api.PUT('/api/v1/me/password', { body: { newPassword } })),
    }),
    withdraw: useMutation({
      mutationFn: () => unwrap(api.DELETE('/api/v1/me')),
      onSuccess: () => {
        qc.clear()
        qc.setQueryData(ME_QUERY_KEY, null)
      },
    }),
    requestReverify: useMutation({
      mutationFn: () => unwrap(api.POST('/api/v1/me/reverify/request')),
    }),
    confirmReverify: useMutation({
      mutationFn: (code: string) =>
        unwrap(api.POST('/api/v1/me/reverify/confirm', { body: { code } })),
      onSuccess: () => qc.invalidateQueries({ queryKey: ME_QUERY_KEY }),
    }),
  }
}

export function useBlock() {
  return useMutation({
    mutationFn: ({ memberId, block }: { memberId: string; block: boolean }) =>
      unwrap(
        block
          ? api.PUT('/api/v1/me/blocks/{memberId}', { params: { path: { memberId } } })
          : api.DELETE('/api/v1/me/blocks/{memberId}', { params: { path: { memberId } } }),
      ),
  })
}
