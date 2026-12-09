/**
 * Returns today's calendar key ('YYYY-MM-DD') in Asia/Kolkata.
 */
export function getTodayISTKey() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());
}

export function isFutureDateKey(dateKey) {
  if (!dateKey) return false;
  return dateKey > getTodayISTKey();
}

export const STUDENT_STATUS_OPTIONS = [
  {
    value: 'present',
    label: 'Present',
    shortLabel: 'P',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/60'
  },
  {
    value: 'absent',
    label: 'Absent',
    shortLabel: 'A',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-rose-300 hover:bg-rose-50/60'
  },
  {
    value: 'late',
    label: 'Late',
    shortLabel: 'L',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:bg-amber-50/60'
  },
  {
    value: 'half-day',
    label: 'Half-day',
    shortLabel: 'HD',
    activeClass: 'bg-purple-600 text-white border-purple-600 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-purple-300 hover:bg-purple-50/60'
  },
  {
    value: 'excused',
    label: 'Excused',
    shortLabel: 'E',
    activeClass: 'bg-indigo-600 text-white border-indigo-600 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/60'
  }
];

export const TEACHER_STATUS_OPTIONS = [
  ...STUDENT_STATUS_OPTIONS.slice(0, 4),
  {
    value: 'on-leave',
    label: 'On Leave',
    shortLabel: 'OL',
    activeClass: 'bg-slate-700 text-white border-slate-700 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
  }
];

export function countStatusEntries(entriesMap = {}, statusOptions = []) {
  const counts = { totalMarked: 0 };
  statusOptions.forEach((opt) => {
    counts[opt.value] = 0;
  });

  Object.values(entriesMap).forEach((entry) => {
    if (entry?.status) {
      counts.totalMarked += 1;
      counts[entry.status] = (counts[entry.status] || 0) + 1;
    }
  });

  return counts;
}

export const STATUS_SHORT_CODES = {
  present: 'P',
  absent: 'A',
  late: 'L',
  'half-day': 'HD',
  excused: 'E',
  'on-leave': 'OL'
};

export const STATUS_CELL_STYLES = {
  present: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  absent: 'bg-rose-100 text-rose-800 border-rose-200',
  late: 'bg-amber-100 text-amber-800 border-amber-200',
  'half-day': 'bg-purple-100 text-purple-800 border-purple-200',
  excused: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'on-leave': 'bg-slate-200 text-slate-800 border-slate-300'
};

