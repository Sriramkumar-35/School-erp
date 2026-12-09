import Notification from '../models/Notification.js';
import ApiError from '../../../utils/apiError.js';
import { toISTDate, toISTDateKey } from '../../../utils/dateIST.js';
import { isSmtpConfigured, sendEmailNotification } from '../../../utils/mailer.js';
import { parsePaginationAndSort, buildPaginationMeta } from '../../../utils/pagination.js';

function buildAbsenceCopy(student, dateKey, sectionLabel) {
  const studentName = `${student.firstName} ${student.lastName}`.trim();
  const guardianName = student.guardian?.guardianName || 'Parent/Guardian';
  const title = `Absence Alert: ${studentName} (${dateKey})`;
  const message = `Dear ${guardianName}, ${studentName} (${student.studentId})${
    sectionLabel ? ` of ${sectionLabel}` : ''
  } was marked absent on ${dateKey}. Please contact the school office if this absence was unplanned.`;

  return { title, message, guardianName };
}

export class NotificationService {
  /**
   * Sends absence notifications for students newly marked absent on a date.
   * Duplicate emails for the same student and date are prevented, and failures
   * never reject or roll back attendance marking.
   */
  static async dispatchAbsenceNotifications(absentItems = [], dateInput, sectionLabel = '') {
    const results = [];
    const istDate = toISTDate(dateInput);
    const dateKey = toISTDateKey(istDate);

    for (const item of absentItems) {
      const { student, attendanceId, sectionId } = item;
      if (!student?._id) continue;

      try {
        // Prevent duplicate notifications/emails for the same student and date
        const existing = await Notification.findOne({
          type: 'student_absence',
          'recipient.student': student._id,
          date: istDate,
          status: { $in: ['sent', 'pending', 'skipped'] }
        });

        if (existing) {
          results.push({ studentId: student._id, deduplicated: true, notificationId: existing._id });
          continue;
        }

        const { title, message, guardianName } = buildAbsenceCopy(student, dateKey, sectionLabel);
        const guardianEmail = student.guardian?.email?.trim().toLowerCase() || '';

        if (!guardianEmail || !isSmtpConfigured()) {
          const reason = !guardianEmail
            ? 'Guardian email address not provided; stored as in-app notification.'
            : 'SMTP environment variables not configured; email delivery skipped.';

          const notif = await Notification.create({
            type: 'student_absence',
            recipient: {
              name: guardianName,
              email: guardianEmail,
              student: student._id
            },
            date: istDate,
            title,
            message,
            channel: 'in-app',
            status: 'skipped',
            error: reason,
            metadata: {
              dateKey,
              section: sectionId || student.sectionRef || null,
              attendanceId: attendanceId || null
            }
          });
          results.push({ studentId: student._id, status: notif.status, notificationId: notif._id });
          continue;
        }

        const notif = await Notification.create({
          type: 'student_absence',
          recipient: {
            name: guardianName,
            email: guardianEmail,
            student: student._id
          },
          date: istDate,
          title,
          message,
          channel: 'email',
          status: 'pending',
          metadata: {
            dateKey,
            section: sectionId || student.sectionRef || null,
            attendanceId: attendanceId || null
          }
        });

        try {
          await sendEmailNotification({
            to: guardianEmail,
            subject: title,
            text: message,
            html: `<p>${message}</p>`
          });
          notif.status = 'sent';
          notif.error = null;
          notif.sentAt = new Date();
          await notif.save();
        } catch (mailErr) {
          notif.status = 'failed';
          notif.error = mailErr.message || 'SMTP delivery failed';
          await notif.save();
        }

        results.push({ studentId: student._id, status: notif.status, notificationId: notif._id });
      } catch (err) {
        // Isolate notification errors so attendance saving is never blocked
        console.error(
          `[Attendance:Notification] Error handling absence alert for student ${student._id}:`,
          err.message
        );
      }
    }

    return results;
  }

  static async getAll(query) {
    const { page, limit, skip, sortOptions } = parsePaginationAndSort(query);
    const filter = {};

    if (query.status) filter.status = query.status;
    if (query.channel) filter.channel = query.channel;
    if (query.type) filter.type = query.type;
    if (query.student) filter['recipient.student'] = query.student;

    if (query.startDate || query.endDate) {
      filter.date = {};
      if (query.startDate) filter.date.$gte = toISTDate(query.startDate);
      if (query.endDate) filter.date.$lte = toISTDate(query.endDate);
    }

    const [notifications, total] = await Promise.all([
      Notification.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('recipient.student', 'studentId firstName lastName guardian')
        .populate({
          path: 'metadata.section',
          select: 'name class',
          populate: { path: 'class', select: 'name' }
        }),
      Notification.countDocuments(filter)
    ]);

    return {
      notifications,
      pagination: buildPaginationMeta(total, page, limit)
    };
  }

  static async markAsRead(id) {
    const notif = await Notification.findById(id);
    if (!notif) {
      throw ApiError.notFound(`Notification with ID ${id} not found`);
    }
    notif.isRead = true;
    await notif.save();
    return notif;
  }

  static async retry(id) {
    const notif = await Notification.findById(id).populate(
      'recipient.student',
      'studentId firstName lastName guardian'
    );
    if (!notif) {
      throw ApiError.notFound(`Notification with ID ${id} not found`);
    }

    if (notif.status === 'sent') {
      throw ApiError.badRequest('This notification has already been sent.');
    }

    const targetEmail =
      notif.recipient?.email?.trim() || notif.recipient?.student?.guardian?.email?.trim() || '';

    if (!targetEmail) {
      notif.status = 'skipped';
      notif.error = 'Guardian email address is missing; cannot send email.';
      await notif.save();
      return notif;
    }

    notif.recipient.email = targetEmail.toLowerCase();

    if (!isSmtpConfigured()) {
      notif.status = 'skipped';
      notif.error = 'SMTP environment variables not configured; retry skipped.';
      await notif.save();
      return notif;
    }

    try {
      notif.channel = 'email';
      await sendEmailNotification({
        to: targetEmail,
        subject: notif.title,
        text: notif.message,
        html: `<p>${notif.message}</p>`
      });
      notif.status = 'sent';
      notif.error = null;
      notif.sentAt = new Date();
    } catch (mailErr) {
      notif.status = 'failed';
      notif.error = mailErr.message || 'SMTP delivery failed during retry';
    }

    await notif.save();
    return notif;
  }
}

export default NotificationService;
