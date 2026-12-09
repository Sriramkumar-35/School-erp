export const STUDENT_ATTENDANCE_STATUSES = [
  'present',
  'absent',
  'late',
  'half-day',
  'excused'
];

export const TEACHER_ATTENDANCE_STATUSES = [
  'present',
  'absent',
  'late',
  'half-day',
  'on-leave'
];

export const HOLIDAY_TYPES = ['public', 'school', 'weekend-override'];

export const NOTIFICATION_TYPES = ['student_absence', 'low_attendance'];
export const NOTIFICATION_CHANNELS = ['email', 'in-app'];
export const NOTIFICATION_STATUSES = ['pending', 'sent', 'skipped', 'failed'];

export const ATTENDANCE_CONFIG = {
  TIMEZONE: 'Asia/Kolkata',
  NON_WORKING_WEEKDAYS: [0], // 0 = Sunday
  LOW_ATTENDANCE_THRESHOLD: 75,
  STUDENT_STATUS_WEIGHTS: {
    present: 1,
    late: 1,         // Late counts as present
    'half-day': 0.5, // Half-day counts as 0.5
    absent: 0,
    excused: null    // Excluded from counted working days denominator
  },
  TEACHER_STATUS_WEIGHTS: {
    present: 1,
    late: 1,
    'half-day': 0.5,
    absent: 0,
    'on-leave': 0
  }
};

/**
 * Calculates attendance counts and weighted percentage from status count tallies.
 * @param {Record<string, number>} statusCounts
 * @param {Record<string, number | null>} weightsMap
 */
export function calculateAttendanceSummary(statusCounts = {}, weightsMap) {
  let totalMarked = 0;
  let countedDays = 0;
  let weightedPresent = 0;

  for (const [status, weight] of Object.entries(weightsMap)) {
    const count = Number(statusCounts[status] || 0);
    totalMarked += count;
    if (weight !== null && weight !== undefined) {
      countedDays += count;
      weightedPresent += count * weight;
    }
  }

  const percentage =
    countedDays > 0 ? Number(((weightedPresent / countedDays) * 100).toFixed(2)) : 0;

  return {
    present: Number(statusCounts.present || 0),
    absent: Number(statusCounts.absent || 0),
    late: Number(statusCounts.late || 0),
    halfDay: Number(statusCounts['half-day'] || 0),
    excused: Number(statusCounts.excused || 0),
    onLeave: Number(statusCounts['on-leave'] || 0),
    totalMarked,
    countedDays,
    weightedPresent: Number(weightedPresent.toFixed(2)),
    percentage
  };
}
