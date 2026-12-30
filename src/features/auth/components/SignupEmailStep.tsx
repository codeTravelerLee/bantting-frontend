import { useState, type FormEvent } from 'react'
import { BadgeCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/Field'
import { Logo } from '@/components/ui/Logo'
import { CATEGORY_META, CATEGORY_ORDER } from '@/features/posts/constants'
import { SCHOOLS } from '@/features/schools/constants'
import { findSchoolByEmail, isValidEmail } from '@/features/schools/utils'
import { ApiError } from '@/lib/api/problem'
import { cn } from '@/lib/cn'
import { useRequestSignupCode } from '../api'

const SUPPORTED_DOMAINS = SCHOOLS.flatMap((school) => school.emailDomains.map((d) => `@${d}`))

interface Props {
  defaultEmail: string
  onSent: (email: string) => void
}

export function SignupEmailStep({ defaultEmail, onSent }: Props) {
  const [email, setEmail] = useState(defaultEmail)
  const requestCode = useRequestSignupCode()

  // 도메인 안내는 화면용 힌트일 뿐임. 지원 여부는 서버(school_email_domain)가 판단함.
  const school = findSchoolByEmail(email)
  const localError =
    email.includes('@') && isValidEmail(email) && !school
      ? '아직 지원하지 않는 학교예요. 곧 열게요!'
      : undefined
  const serverError = requestCode.error instanceof ApiError ? requestCode.error.message : undefined

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const normalized = email.trim().toLowerCase()
    requestCode.mutate(normalized, { onSuccess: () => onSent(normalized) })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <Logo />
      <h1 className="mt-6 text-[28px] leading-tight font-bold text-balance">
        혼자 사기 아까우면,
        <br />
        우리 학교 사람이랑 반띵
      </h1>
      <p className="mt-3 text-stone-600">학교 이메일로 인증한 학생끼리만 만나요.</p>

      <ul className="mt-6 grid grid-cols-2 gap-2">
        {CATEGORY_ORDER.map((id) => {
          const meta = CATEGORY_META[id]
          const Icon = meta.icon
          return (
            <li key={id} className={cn('rounded-2xl p-3.5', meta.tone.soft)}>
              <Icon className={cn('size-5', meta.tone.icon)} />
              <p className="mt-2 text-sm font-bold">{meta.name}</p>
              <p className="mt-0.5 text-xs text-stone-600">{meta.tagline}</p>
            </li>
          )
        })}
      </ul>

      <div className="mt-8">
        <TextField
          label="학교 이메일"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="학번@skku.edu"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            requestCode.reset()
          }}
          error={localError ?? serverError}
          hint={
            school ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                <BadgeCheck className="size-4" />
                {school.name} 메일이에요
                {school.emailDomains.length > 1 && (
                  <span className="font-normal text-stone-500">
                    {' '}
                    · {school.emailDomains.join(', ')}는 아이디가 같으면 한 계정이에요
                  </span>
                )}
              </span>
            ) : (
              `지금은 ${SUPPORTED_DOMAINS.join(', ')} 메일을 지원해요.`
            )
          }
        />
      </div>

      <div className="mt-auto pt-8">
        <Button type="submit" size="lg" fullWidth disabled={!school || requestCode.isPending}>
          {requestCode.isPending ? '보내는 중…' : '인증번호 받기'}
        </Button>
      </div>
    </form>
  )
}
