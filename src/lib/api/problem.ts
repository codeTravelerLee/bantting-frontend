/** 백엔드 ProblemDetail + code (BE-20). 화면 분기는 `code`로 함. */
export interface Problem {
  type?: string
  title?: string
  status: number
  detail?: string
  code: string
  violations?: { field: string; message: string }[]
}

export class ApiError extends Error {
  readonly problem: Problem

  constructor(problem: Problem) {
    super(problem.detail ?? problem.title ?? problem.code)
    this.name = 'ApiError'
    this.problem = problem
  }

  get code() {
    return this.problem.code
  }

  get status() {
    return this.problem.status
  }
}

export function toApiError(error: unknown, response: Response): ApiError {
  if (error && typeof error === 'object' && 'code' in error) {
    return new ApiError({ status: response.status, ...(error as Omit<Problem, 'status'>) })
  }
  return new ApiError({ status: response.status, code: 'UNKNOWN' })
}
