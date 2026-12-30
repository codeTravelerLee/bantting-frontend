import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { TextField } from '@/components/ui/Field'
import { useCampuses } from '@/features/schools/api'
import { applyServerErrors } from '@/lib/api/formErrors'
import { ApiError } from '@/lib/api/problem'
import type { components } from '@/lib/api/schema'
import { useSignup, useTerms } from '../api'
import { signupProfileSchema, type SignupProfileForm } from '../schemas'
import type { VerifiedSchool } from './SignupCodeStep'

type Member = components['schemas']['MemberResponse']

const TERMS_LABEL: Record<string, string> = {
  SERVICE: '서비스 이용약관',
  PRIVACY_COLLECTION: '개인정보 수집·이용',
  RETENTION_AFTER_WITHDRAWAL: '탈퇴 후 1년 거래 기록 보관 (먹튀 대응)',
  GENDER_OPTIONAL: '성별 수집 (같은 성별끼리 한끼반띵용)',
}

interface Props {
  verified: VerifiedSchool
  onSignedUp: (member: Member) => void
  /** 소셜 로그인에서 넘어왔으면 그 제공자 이름. 비밀번호 칸을 숨김. */
  socialProviderName?: string
  /** 가입 토큰이 만료되면 메일 인증부터 다시 */
  onExpired: () => void
}

export function SignupProfileStep({ verified, onSignedUp, onExpired, socialProviderName }: Props) {
  const passwordless = socialProviderName !== undefined
  const campuses = useCampuses(verified.schoolCode)
  const terms = useTerms()
  const signup = useSignup()

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors },
  } = useForm<SignupProfileForm>({
    resolver: zodResolver(signupProfileSchema(passwordless)),
    defaultValues: {
      nickname: '',
      campusCode: '',
      password: '',
      passwordConfirm: '',
      gender: null,
      agreedTermsIds: [],
    },
  })

  const agreed = useWatch({ control, name: 'agreedTermsIds' })
  const genderTerms = terms.data?.find((t) => t.type === 'GENDER_OPTIONAL')
  const genderAllowed = genderTerms !== undefined && agreed.includes(genderTerms.id)
  const requiredIds = terms.data?.filter((t) => t.required).map((t) => t.id) ?? []
  // 약관을 아직 못 불러왔으면 빈 배열의 every()가 true가 되므로 따로 막음
  const allRequiredAgreed = terms.isSuccess && requiredIds.every((id) => agreed.includes(id))

  const toggleTerms = (id: number) => {
    const next = agreed.includes(id) ? agreed.filter((v) => v !== id) : [...agreed, id]
    setValue('agreedTermsIds', next)
    // 성별 동의를 철회하면 입력한 성별도 지움
    if (genderTerms && id === genderTerms.id && !next.includes(id)) setValue('gender', null)
  }

  const onSubmit = handleSubmit((form) => {
    signup.mutate(
      {
        verificationToken: verified.verificationToken,
        nickname: form.nickname,
        campusCode: form.campusCode,
        password: passwordless ? null : form.password,
        gender: form.gender,
        agreedTermsIds: form.agreedTermsIds,
      },
      {
        onSuccess: (member) => onSignedUp(member),
        onError: (error) => {
          if (error instanceof ApiError && error.code === 'VERIFICATION_TOKEN_INVALID') {
            onExpired()
            return
          }
          applyServerErrors(error, setError, {
            MEMBER_NICKNAME_DUPLICATED: 'nickname',
            PASSWORD_COMPROMISED: 'password',
            CAMPUS_NOT_FOUND: 'campusCode',
            REQUIRED_TERMS_NOT_AGREED: 'agreedTermsIds',
            GENDER_CONSENT_REQUIRED: 'gender',
          })
        },
      },
    )
  })

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col" noValidate>
      <h1 className="text-[26px] leading-tight font-bold">
        {verified.schoolName} 인증 완료!
        <br />
        어떻게 불러드릴까요?
      </h1>

      <div className="mt-8 flex flex-col gap-6">
        <TextField
          label="닉네임"
          placeholder="예: 율전야식러"
          maxLength={12}
          error={errors.nickname?.message}
          hint="한글·영문·숫자·_ 2~12자"
          autoFocus
          {...register('nickname')}
        />

        <Controller
          control={control}
          name="campusCode"
          render={({ field, fieldState }) => (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-stone-700">
                주로 있는 캠퍼스
              </legend>
              <div className="flex flex-wrap gap-2">
                {campuses.data?.map((campus) => (
                  <Chip
                    key={campus.code}
                    selected={field.value === campus.code}
                    onClick={() => field.onChange(campus.code)}
                  >
                    {campus.shortName} · {campus.name}
                  </Chip>
                ))}
              </div>
              {fieldState.error && (
                <p className="mt-1.5 text-[13px] text-red-500">{fieldState.error.message}</p>
              )}
            </fieldset>
          )}
        />

        {passwordless ? (
          <p className="rounded-xl bg-stone-50 p-3 text-sm text-stone-600">
            {socialProviderName} 계정으로 로그인해요. 비밀번호는 나중에 설정할 수 있어요.
          </p>
        ) : (
          <>
            <TextField
              label="비밀번호"
              type="password"
              autoComplete="new-password"
              error={errors.password?.message}
              hint="10자 이상. 문장처럼 길게 만들면 기억하기 쉬워요."
              {...register('password')}
            />
            <TextField
              label="비밀번호 확인"
              type="password"
              autoComplete="new-password"
              error={errors.passwordConfirm?.message}
              {...register('passwordConfirm')}
            />
          </>
        )}

        <fieldset className="rounded-2xl border border-stone-200 p-4">
          <legend className="px-1 text-sm font-semibold text-stone-700">약관 동의</legend>
          <ul className="flex flex-col gap-3">
            {terms.data?.map((t) => (
              <li key={t.id} className="flex items-center gap-3">
                <input
                  id={`terms-${t.id}`}
                  type="checkbox"
                  className="size-5 accent-brand-500"
                  checked={agreed.includes(t.id)}
                  onChange={() => toggleTerms(t.id)}
                />
                <label htmlFor={`terms-${t.id}`} className="flex-1 text-sm">
                  <span className={t.required ? 'text-brand-600' : 'text-stone-400'}>
                    [{t.required ? '필수' : '선택'}]
                  </span>{' '}
                  {TERMS_LABEL[t.type] ?? t.type}
                </label>
                <a
                  href={t.contentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-stone-500 underline"
                >
                  보기
                </a>
              </li>
            ))}
          </ul>
          {errors.agreedTermsIds && (
            <p className="mt-2 text-[13px] text-red-500">{errors.agreedTermsIds.message}</p>
          )}
        </fieldset>

        {genderAllowed && (
          <Controller
            control={control}
            name="gender"
            render={({ field, fieldState }) => (
              <fieldset>
                <legend className="mb-2 text-sm font-semibold text-stone-700">성별 (선택)</legend>
                <div className="flex gap-2">
                  <Chip
                    selected={field.value === 'FEMALE'}
                    onClick={() => field.onChange('FEMALE')}
                  >
                    여성
                  </Chip>
                  <Chip selected={field.value === 'MALE'} onClick={() => field.onChange('MALE')}>
                    남성
                  </Chip>
                  <Chip selected={field.value === null} onClick={() => field.onChange(null)}>
                    밝히지 않음
                  </Chip>
                </div>
                {fieldState.error && (
                  <p className="mt-1.5 text-[13px] text-red-500">{fieldState.error.message}</p>
                )}
              </fieldset>
            )}
          />
        )}

        {errors.root && <p className="text-sm text-red-500">{errors.root.message}</p>}
      </div>

      <div className="mt-auto pt-8">
        <Button type="submit" size="lg" fullWidth disabled={!allRequiredAgreed || signup.isPending}>
          {signup.isPending ? '가입하는 중…' : '반띵 시작하기'}
        </Button>
      </div>
    </form>
  )
}
