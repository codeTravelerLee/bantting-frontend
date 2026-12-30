import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from './problem'

/**
 * 서버 오류를 폼에 붙임. Bean Validation 오류(violations)는 해당 필드에,
 * 업무 오류는 codeToField로 지정한 필드에, 나머지는 root에 붙임.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  codeToField: Partial<Record<string, Path<T>>> = {},
) {
  if (!(error instanceof ApiError)) {
    setError('root', { message: '네트워크 상태를 확인해 주세요.' })
    return
  }
  const { violations, detail } = error.problem
  if (violations?.length) {
    for (const v of violations) setError(v.field as Path<T>, { message: v.message })
    return
  }
  const field = codeToField[error.code]
  setError(field ?? 'root', { message: detail ?? '잠시 후 다시 시도해 주세요.' })
}
