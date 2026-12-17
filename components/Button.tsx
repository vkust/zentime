import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const baseStyles =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-blue-600 text-white shadow-lg shadow-blue-900/20 hover:bg-blue-500 focus-visible:ring-blue-400',
  secondary: 'bg-slate-700 text-slate-100 hover:bg-slate-600 focus-visible:ring-blue-400',
  danger: 'bg-rose-600 text-white shadow-lg shadow-rose-900/20 hover:bg-rose-500 focus-visible:ring-rose-400',
  ghost: 'bg-transparent text-slate-400 hover:bg-slate-800/50 hover:text-white focus-visible:ring-blue-400',
  success: 'bg-green-700 text-white shadow-lg shadow-green-900/20 hover:bg-green-800 focus-visible:ring-green-400',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 text-sm',
  md: 'px-6 py-3',
  lg: 'px-8 py-3',
};

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) => (
  <button
    type={type}
    className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
    {...props}
  >
    {children}
  </button>
);
