import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'quiet';
type Size = 'sm' | 'md' | 'lg';

const V: Record<Variant, string> = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
  quiet: 'btn-outline',
};
const S: Record<Size, string> = { sm: 'btn-sm', md: 'btn-md', lg: 'btn-lg' };

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }>(
  ({ variant = 'secondary', size = 'md', className, ...rest }, ref) => <button ref={ref} className={cn('btn', V[variant], S[size], className)} {...rest} />,
);
Button.displayName = 'Button';
