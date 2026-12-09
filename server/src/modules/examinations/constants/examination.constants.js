export const EXAM_SCALE_STATUSES = ['active', 'inactive', 'archived'];
export const EXAM_TYPE_STATUSES = ['active', 'inactive', 'archived'];

export const EXAM_STATUSES = [
  'draft',
  'scheduled',
  'ongoing',
  'completed',
  'published',
  'archived'
];

export const EXAM_SUBJECT_STATUSES = ['scheduled', 'completed', 'cancelled'];

export const RESULT_STATUSES = ['pass', 'pass_with_grace', 'fail', 'absent', 'exempt'];
export const SUBJECT_RESULT_STATUSES = ['pass', 'pass_with_grace', 'fail', 'absent', 'exempt'];

/**
 * Centralized calculation, passing, grace marks, and ranking policy for Phase 5 Examinations.
 */
export const EXAM_CONFIG = {
  PERCENTAGE_DECIMALS: 2,
  MIN_OVERALL_PASS_PERCENT: 33,
  // Policy: 'ALL_SUBJECTS_AND_AGGREGATE' requires passing every non-exempt subject AND overall percentage
  PASS_POLICY: 'ALL_SUBJECTS_AND_AGGREGATE',
  GRACE_MARKS: {
    ENABLED: false, // Can be enabled per-config or via publish options when allowed
    MAX_PER_SUBJECT: 3,
    MAX_TOTAL_PER_EXAM: 5,
    MAX_FAILED_SUBJECTS: 1
  },
  RANKING: {
    RANK_ONLY_PASSED: true, // Failed / absent / all-exempt students get rank: null
    TIE_POLICY: 'STANDARD_COMPETITION' // 1, 1, 3
  }
};

export const DEFAULT_GRADING_BANDS = [
  { minPercent: 90, maxPercent: 100, grade: 'A+', gradePoint: 10, remark: 'Outstanding' },
  { minPercent: 80, maxPercent: 89.99, grade: 'A', gradePoint: 9, remark: 'Excellent' },
  { minPercent: 70, maxPercent: 79.99, grade: 'B+', gradePoint: 8, remark: 'Very Good' },
  { minPercent: 60, maxPercent: 69.99, grade: 'B', gradePoint: 7, remark: 'Good' },
  { minPercent: 50, maxPercent: 59.99, grade: 'C', gradePoint: 6, remark: 'Above Average' },
  { minPercent: 40, maxPercent: 49.99, grade: 'D', gradePoint: 5, remark: 'Average' },
  { minPercent: 33, maxPercent: 39.99, grade: 'E', gradePoint: 4, remark: 'Pass' },
  { minPercent: 0, maxPercent: 32.99, grade: 'F', gradePoint: 0, remark: 'Needs Improvement' }
];

export const DEFAULT_EXAM_TYPES = [
  { name: 'Unit Test', code: 'UT', weightage: 10, description: 'Periodic unit assessment' },
  { name: 'Quarterly', code: 'QT', weightage: 20, description: 'First quarter term evaluation' },
  { name: 'Half-Yearly', code: 'HY', weightage: 30, description: 'Mid-year comprehensive examination' },
  { name: 'Annual', code: 'AN', weightage: 40, description: 'Final year-end examination' }
];

export function roundScore(value, decimals = EXAM_CONFIG.PERCENTAGE_DECIMALS) {
  const factor = 10 ** decimals;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

/**
 * Validates that grading scale bands are bounded within 0..100 and never overlap.
 * Returns null if valid, or a descriptive error string.
 */
export function validateGradingBands(bands = []) {
  if (!Array.isArray(bands) || bands.length === 0) {
    return 'At least one grading band is required.';
  }

  const normalized = bands.map((b, idx) => ({
    idx,
    grade: String(b.grade || '').trim(),
    minPercent: Number(b.minPercent),
    maxPercent: Number(b.maxPercent)
  }));

  for (const b of normalized) {
    if (!b.grade) {
      return `Band #${b.idx + 1}: grade label is required.`;
    }
    if (Number.isNaN(b.minPercent) || Number.isNaN(b.maxPercent)) {
      return `Band '${b.grade}': minPercent and maxPercent must be valid numbers.`;
    }
    if (b.minPercent < 0 || b.maxPercent > 100) {
      return `Band '${b.grade}': percentages must stay between 0 and 100.`;
    }
    if (b.minPercent > b.maxPercent) {
      return `Band '${b.grade}': minPercent (${b.minPercent}) cannot exceed maxPercent (${b.maxPercent}).`;
    }
  }

  const sorted = [...normalized].sort((a, b) => a.minPercent - b.minPercent || a.maxPercent - b.maxPercent);
  for (let i = 0; i < sorted.length - 1; i++) {
    const curr = sorted[i];
    const next = sorted[i + 1];
    if (curr.maxPercent >= next.minPercent) {
      return `Overlapping grading bands: '${curr.grade}' (${curr.minPercent}-${curr.maxPercent}%) overlaps with '${next.grade}' (${next.minPercent}-${next.maxPercent}%).`;
    }
  }

  return null;
}

/**
 * Resolves grade, gradePoint and remark for a percentage against configured scale bands.
 */
export function resolveGradeFromBands(percentage, bands = []) {
  const pct = Number(percentage || 0);
  const sortedDesc = [...bands].sort((a, b) => b.minPercent - a.minPercent);

  const exact = sortedDesc.find((b) => pct >= b.minPercent && pct <= b.maxPercent);
  if (exact) {
    return {
      grade: exact.grade,
      gradePoint: Number(exact.gradePoint ?? 0),
      remark: exact.remark || ''
    };
  }

  // Fallback for discrete integer bands (e.g. 89.5 when scale uses 80-89 and 90-100)
  const lowerBoundMatch = sortedDesc.find((b) => pct >= b.minPercent);
  if (lowerBoundMatch) {
    return {
      grade: lowerBoundMatch.grade,
      gradePoint: Number(lowerBoundMatch.gradePoint ?? 0),
      remark: lowerBoundMatch.remark || ''
    };
  }

  const lowest = sortedDesc[sortedDesc.length - 1];
  return lowest
    ? { grade: lowest.grade, gradePoint: Number(lowest.gradePoint ?? 0), remark: lowest.remark || '' }
    : { grade: 'N/A', gradePoint: 0, remark: '' };
}
