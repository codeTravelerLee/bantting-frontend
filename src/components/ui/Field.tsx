import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

const CONTROL_CLASS =
  'w-full rounded-xl border border-stone-200 bg-white px-4 text-[16px] text-stone-900 transition-colors placeholder:text-stone-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100 focus:outline-none aria-invalid:border-red-400'

interface FieldShellProps {
  id: string
  label?: string
  hint?: ReactNode
  error?: string
  children: ReactNode
}

function FieldShell({ id, label, hint, error, children }: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-sm font-semibold text-stone-700">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-message`} className="text-[13px] text-red-500">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-message`} className="text-[13px] text-stone-500">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

interface TextFieldProps extends ComponentProps<'input'> {
  label?: string
  hint?: ReactNode
  error?: string
  /** 입력창 오른쪽에 붙는 단위 (예: 원, 개) */
  suffix?: string
}

export function TextField({ label, hint, error, suffix, className, id, ...props }: TextFieldProps) {
  const fallbackId = useId()
  const inputId = id ?? fallbackId

  return (
    <FieldShell id={inputId} label={label} hint={hint} error={error}>
      <div className="relative">
        <input
          id={inputId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error || hint ? `${inputId}-message` : undefined}
          className={cn(CONTROL_CLASS, 'h-12', suffix && 'pr-12', className)}
          {...props}
        />
        {suffix && (
          <span className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm text-stone-500">
            {suffix}
          </span>
        )}
      </div>
    </FieldShell>
  )
}

interface TextAreaFieldProps extends ComponentProps<'textarea'> {
  label?: string
  hint?: ReactNode
  error?: string
}

export function TextAreaField({ label, hint, error, className, id, ...props }: TextAreaFieldProps) {
  const fallbackId = useId()
  const inputId = id ?? fallbackId

  return (
    <FieldShell id={inputId} label={label} hint={hint} error={error}>
      <textarea
        id={inputId}
        aria-invalid={Boolean(error) || undefined}
        className={cn(CONTROL_CLASS, 'min-h-28 resize-none py-3 leading-relaxed', className)}
        {...props}
      />
    </FieldShell>
  )
}

interface SelectFieldProps extends ComponentProps<'select'> {
  label?: string
  hint?: ReactNode
  options: { value: string; label: string }[]
}

export function SelectField({ label, hint, options, className, id, ...props }: SelectFieldProps) {
  const fallbackId = useId()
  const inputId = id ?? fallbackId

  return (
    <FieldShell id={inputId} label={label} hint={hint}>
      <select
        id={inputId}
        className={cn(CONTROL_CLASS, 'h-12 appearance-none', className)}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  )
}
