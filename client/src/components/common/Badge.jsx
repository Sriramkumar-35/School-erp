import React from 'react';

export const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  className = '',
  dot = false
}) => {
  const variants = {
    default: 'bg-slate-100 text-slate-700 border-slate-200',
    primary: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border-rose-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'on-leave': 'bg-amber-50 text-amber-700 border-amber-200',
    inactive: 'bg-slate-100 text-slate-600 border-slate-200',
    transferred: 'bg-amber-50 text-amber-700 border-amber-200',
    resigned: 'bg-rose-50 text-rose-700 border-rose-200',
    'full-time': 'bg-indigo-50 text-indigo-700 border-indigo-200',
    'part-time': 'bg-purple-50 text-purple-700 border-purple-200',
    contract: 'bg-slate-100 text-slate-700 border-slate-200'
  };

  const dots = {
    default: 'bg-slate-500',
    primary: 'bg-indigo-500',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    active: 'bg-emerald-500',
    'on-leave': 'bg-amber-500',
    inactive: 'bg-slate-400',
    transferred: 'bg-amber-500',
    resigned: 'bg-rose-500'
  };

  const sizes = {
    sm: 'text-[11px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3 py-1.5 gap-2'
  };

  const appliedVariant = variants[variant] || variants.default;

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${appliedVariant} ${sizes[size] || sizes.md} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${dots[variant] || 'bg-current'}`}
        />
      )}
      {children}
    </span>
  );
};

export default Badge;
