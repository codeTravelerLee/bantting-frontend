import { z } from 'zod'

/** 서버 SignupRequest의 Bean Validation과 같은 규칙. 서버가 최종 판단하고, 이건 빠른 피드백용임. */
/** 소셜로 시작한 가입이면 비밀번호 없이도 됨 (나중에 설정 가능). */
export const signupProfileSchema = (passwordless: boolean) =>
  z
    .object({
      nickname: z
        .string()
        .trim()
        .regex(/^[가-힣a-zA-Z0-9_]{2,12}$/, '한글·영문·숫자·_ 2~12자로 지어 주세요.'),
      campusCode: z.string().min(1, '캠퍼스를 골라 주세요.'),
      password: passwordless
        ? z.string().max(0)
        : z.string().min(10, '10자 이상이어야 해요.').max(64, '64자 이하여야 해요.'),
      passwordConfirm: z.string(),
      gender: z.enum(['MALE', 'FEMALE']).nullable(),
      agreedTermsIds: z.array(z.number()),
    })
    .refine((v) => v.password === v.passwordConfirm, {
      path: ['passwordConfirm'],
      message: '비밀번호가 서로 달라요.',
    })

export type SignupProfileForm = z.infer<ReturnType<typeof signupProfileSchema>>

export const loginSchema = z.object({
  email: z.string().trim().min(1, '학교 메일을 입력해 주세요.'),
  password: z.string().min(1, '비밀번호를 입력해 주세요.'),
  rememberMe: z.boolean(),
})

export type LoginForm = z.infer<typeof loginSchema>
