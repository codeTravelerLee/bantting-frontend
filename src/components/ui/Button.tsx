import type { ComponentProps } from 'react'
import { buttonStyles, type ButtonStyleOptions } from './buttonStyles'

type ButtonProps = ComponentProps<'button'> & Omit<ButtonStyleOptions, 'className'>

export function Button({
  variant,
  size,
  fullWidth,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, fullWidth, className })}
      {...props}
    />
  )
}
