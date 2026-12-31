import type { ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva('ed-button', { variants: { variant: { primary: 'ed-button-primary', secondary: 'ed-button-secondary', ghost: 'ed-button-ghost', danger: 'ed-button-danger' }, size: { sm: 'ed-button-sm', md: 'ed-button-md', lg: 'ed-button-lg' } }, defaultVariants: { variant: 'secondary', size: 'md' } });

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) { return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />; }
