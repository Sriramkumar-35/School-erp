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
    contract: 'bg-slate-100 text-slate-700 border-slate-200',
    upcoming: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    completed: 'bg-slate-100 text-slate-700 border-slate-200',
    archived: 'bg-rose-50 text-rose-700 border-rose-200',
    core: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    elective: 'bg-purple-50 text-purple-700 border-purple-200',
    'co-curricular': 'bg-amber-50 text-amber-700 border-amber-200',
    present: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    absent: 'bg-rose-50 text-rose-700 border-rose-200',
    late: 'bg-amber-50 text-amber-700 border-amber-200',
    'half-day': 'bg-purple-50 text-purple-700 border-purple-200',
    excused: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    sent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    failed: 'bg-rose-50 text-rose-700 border-rose-200',
    skipped: 'bg-slate-100 text-slate-600 border-slate-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    draft: 'bg-slate-100 text-slate-700 border-slate-200',
    scheduled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    ongoing: 'bg-amber-50 text-amber-700 border-amber-200',
    published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
    pass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pass_with_grace: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    fail: 'bg-rose-50 text-rose-700 border-rose-200',
    exempt: 'bg-purple-50 text-purple-700 border-purple-200'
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
    resigned: 'bg-rose-500',
    upcoming: 'bg-indigo-500',
    completed: 'bg-slate-500',
    archived: 'bg-rose-500',
    present: 'bg-emerald-500',
    absent: 'bg-rose-500',
    late: 'bg-amber-500',
    'half-day': 'bg-purple-500',
    excused: 'bg-indigo-500',
    sent: 'bg-emerald-500',
    failed: 'bg-rose-500',
    skipped: 'bg-slate-400',
    pending: 'bg-amber-500',
    draft: 'bg-slate-500',
    scheduled: 'bg-indigo-500',
    ongoing: 'bg-amber-500',
    published: 'bg-emerald-500',
    cancelled: 'bg-rose-500',
    pass: 'bg-emerald-500',
    pass_with_grace: 'bg-indigo-500',
    fail: 'bg-rose-500',
    exempt: 'bg-purple-500'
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
