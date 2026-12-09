export const DEFAULT_GRADING_BAND_TEMPLATE = [
  { minPercent: 90, maxPercent: 100, grade: 'A+', gradePoint: 10, remark: 'Outstanding' },
  { minPercent: 80, maxPercent: 89.99, grade: 'A', gradePoint: 9, remark: 'Excellent' },
  { minPercent: 70, maxPercent: 79.99, grade: 'B+', gradePoint: 8, remark: 'Very Good' },
  { minPercent: 60, maxPercent: 69.99, grade: 'B', gradePoint: 7, remark: 'Good' },
  { minPercent: 50, maxPercent: 59.99, grade: 'C', gradePoint: 6, remark: 'Above Average' },
  { minPercent: 40, maxPercent: 49.99, grade: 'D', gradePoint: 5, remark: 'Average' },
  { minPercent: 33, maxPercent: 39.99, grade: 'E', gradePoint: 4, remark: 'Pass' },
  { minPercent: 0, maxPercent: 32.99, grade: 'F', gradePoint: 0, remark: 'Needs Improvement' }
];

/**
 * Formats an ISO date string consistently in Asia/Kolkata YYYY-MM-DD for inputs & displays.
 */
export function toISTDateInput(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(d);
}

export function formatExamDateDisplay(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

/**
 * Live validation for grading bands: detects overlaps (blocking errors) and coverage gaps (warnings).
 */
export function validateGradingBandsClient(bands = []) {
  const errors = [];
  const warnings = [];

  if (!Array.isArray(bands) || bands.length === 0) {
    errors.push('At least one grading band is required.');
    return { errors, warnings, isValid: false };
  }

  const normalized = bands.map((b, index) => ({
    index,
    grade: String(b.grade || '').trim().toUpperCase(),
    minPercent: b.minPercent === '' || b.minPercent === null ? NaN : Number(b.minPercent),
    maxPercent: b.maxPercent === '' || b.maxPercent === null ? NaN : Number(b.maxPercent)
  }));

  const seenGrades = new Set();
  for (const row of normalized) {
    if (!row.grade) {
      errors.push(`Row #${row.index + 1}: Grade label is required.`);
    } else if (seenGrades.has(row.grade)) {
      warnings.push(`Duplicate grade label '${row.grade}' appears multiple times.`);
    } else {
      seenGrades.add(row.grade);
    }

    if (Number.isNaN(row.minPercent) || Number.isNaN(row.maxPercent)) {
      errors.push(`Row #${row.index + 1}: Min and Max percentages must be valid numbers.`);
      continue;
    }
    if (row.minPercent < 0 || row.maxPercent > 100) {
      errors.push(`Band '${row.grade || row.index + 1}': Percentages must be between 0 and 100.`);
    }
    if (row.minPercent > row.maxPercent) {
      errors.push(
        `Band '${row.grade || row.index + 1}': Min (${row.minPercent}%) cannot exceed Max (${row.maxPercent}%).`
      );
    }
  }

  const validNumeric = normalized
    .filter((r) => !Number.isNaN(r.minPercent) && !Number.isNaN(r.maxPercent) && r.minPercent <= r.maxPercent)
    .sort((a, b) => a.minPercent - b.minPercent || a.maxPercent - b.maxPercent);

  if (validNumeric.length > 0) {
    if (validNumeric[0].minPercent > 0) {
      warnings.push(`Coverage gap: 0% to ${Math.max(0, validNumeric[0].minPercent - 0.01).toFixed(2)}% has no band.`);
    }

    for (let i = 0; i < validNumeric.length - 1; i++) {
      const curr = validNumeric[i];
      const next = validNumeric[i + 1];
      if (curr.maxPercent >= next.minPercent) {
        errors.push(
          `Overlap: '${curr.grade || `Row ${curr.index + 1}`}' (${curr.minPercent}-${curr.maxPercent}%) overlaps '${next.grade || `Row ${next.index + 1}`}' (${next.minPercent}-${next.maxPercent}%).`
        );
      } else if (next.minPercent - curr.maxPercent > 1.01) {
        warnings.push(
          `Coverage gap between ${curr.maxPercent}% ('${curr.grade}') and ${next.minPercent}% ('${next.grade}').`
        );
      } else if (next.minPercent - curr.maxPercent > 0.02) {
        warnings.push(
          `Decimal gap (${curr.maxPercent}% to ${next.minPercent}%): consider using .99 upper bounds like 89.99%.`
        );
      }
    }

    const last = validNumeric[validNumeric.length - 1];
    if (last.maxPercent < 100) {
      warnings.push(`Coverage gap: ${last.maxPercent}% to 100% is uncovered.`);
    }
  }

  return {
    errors,
    warnings,
    isValid: errors.length === 0
  };
}
