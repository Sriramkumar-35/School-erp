import { Router } from 'express';
import { authenticate, authorize } from '../../../middleware/auth.js';
import { getAcademicsStats } from '../controllers/timetable.controller.js';

import academicYearRoutes from './academicYear.routes.js';
import classRoutes from './class.routes.js';
import sectionRoutes from './section.routes.js';
import subjectRoutes from './subject.routes.js';
import allocationRoutes from './allocation.routes.js';
import timetableRoutes from './timetable.routes.js';

const router = Router();

// All academics endpoints require authenticated admin
router.use(authenticate);
router.use(authorize('admin'));

router.get('/stats', getAcademicsStats);

router.use('/academic-years', academicYearRoutes);
router.use('/classes', classRoutes);
router.use('/sections', sectionRoutes);
router.use('/subjects', subjectRoutes);
router.use('/allocations', allocationRoutes);
router.use('/timetable', timetableRoutes);

export default router;
