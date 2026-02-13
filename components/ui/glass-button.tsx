import React from 'react'
import { cn } from '@/lib/utils'

interface GlassButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    children: React.ReactNode
    variant?: 'default' | 'danger' | 'success'
    size?: 'sm' | 'md' | 'lg'
}

export function GlassButton({
    children,
    className,
    variant = 'default',
    size = 'md',
    ...props
}: GlassButtonProps) {
    const baseStyles = `
        glass-button
        flex items-center justify-center gap-1.5
        outline-none cursor-pointer
        transition-all duration-200 ease-in-out
        font-semibold
        border border-[#8F9092]
        text-[#606060]
        [text-shadow:0_1px_#fff]
    `

    const sizeStyles = {
        sm: 'h-9 px-4 text-xs min-w-[30px]',
        md: 'h-[50px] px-6 text-sm min-w-[150px]',
        lg: 'h-12 px-6 text-base min-w-[150px]'
    }

    const variantStyles = {
        default: '', // Lets CSS handle it
        danger: 'bg-gradient-to-t from-[#ffcdd2] via-[#fff] to-[#ffebee]',
        success: 'bg-gradient-to-t from-[#c8e6c9] via-[#fff] to-[#e8f5e9]'
    }

    return (
        <button
            className={cn(
                baseStyles,
                sizeStyles[size],
                variantStyles[variant],
                className
            )}
            {...props}
        >
            {children}
        </button>
    )
}
