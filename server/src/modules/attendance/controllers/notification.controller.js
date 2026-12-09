import NotificationService from '../services/notification.service.js';
import ApiResponse from '../../../utils/apiResponse.js';
import asyncHandler from '../../../utils/asyncHandler.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const result = await NotificationService.getAll(req.query);
  return ApiResponse.success(res, result, 'Notifications fetched successfully');
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notif = await NotificationService.markAsRead(req.params.id);
  return ApiResponse.success(res, notif, 'Notification marked as read');
});

export const retryNotification = asyncHandler(async (req, res) => {
  const notif = await NotificationService.retry(req.params.id);
  return ApiResponse.success(
    res,
    notif,
    notif.status === 'sent'
      ? 'Notification email sent successfully'
      : `Notification retry finished with status '${notif.status}'`
  );
});
