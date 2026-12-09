import { Router } from 'express';
import { authenticate, authorize } from '../../../middleware/auth.js';
import { getAttendanceStats } from '../controllers/reports.controller.js';

import studentAttendanceRoutes from './studentAttendance.routes.js';
import teacherAttendanceRoutes from './teacherAttendance.routes.js';
import holidayRoutes from './holiday.routes.js';
import reportRoutes from './reports.routes.js';
import notificationRoutes from './notification.routes.js';

const router = Router();

// All attendance endpoints require authenticated admin
router.use(authenticate);
router.use(authorize('admin'));

router.get('/stats', getAttendanceStats);

router.use('/students', studentAttendanceRoutes);
router.use('/teachers', teacherAttendanceRoutes);
router.use('/holidays', holidayRoutes);
router.use('/reports', reportRoutes);
router.use('/notifications', notificationRoutes);

export default router;
