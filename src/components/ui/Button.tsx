import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  children: React.ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#1B4D3E] text-white border border-[#1B4D3E] hover:bg-[#143B2F] disabled:opacity-50',
  secondary:
    'bg-white text-[#1A1D1B] border border-[#E2DFD7] hover:bg-[#F3F1EB] hover:border-[#CEC9BE] disabled:opacity-50',
  ghost:
    'bg-transparent text-[#5B625D] border border-transparent hover:bg-[#F3F1EB] hover:text-[#1A1D1B] disabled:opacity-50',
  danger:
    'bg-white text-[#9E2A2B] border border-[#ECC7C5] hover:bg-[#FDF0EF] disabled:opacity-50',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-[5px]',
  md: 'h-9 px-3.5 text-[13px] gap-2 rounded-[6px]',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  type = 'button',
  ...rest
}) => {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center font-medium transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
};
