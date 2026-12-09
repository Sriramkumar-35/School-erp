import { Router } from 'express';
import {
  getNotifications,
  markNotificationRead,
  retryNotification
} from '../controllers/notification.controller.js';
import { notificationQuerySchema } from '../validators/attendance.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/', validate(notificationQuerySchema, 'query'), getNotifications);
router.patch('/:id/read', markNotificationRead);
router.post('/:id/retry', retryNotification);

export default router;
