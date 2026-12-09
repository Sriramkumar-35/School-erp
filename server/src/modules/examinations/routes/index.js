import { Router } from 'express';
import { authenticate, authorize } from '../../../middleware/auth.js';

import gradingScaleRoutes from './gradingScale.routes.js';
import examTypeRoutes from './examType.routes.js';
import examRoutes from './exam.routes.js';
import markRoutes from './mark.routes.js';
import resultRoutes from './result.routes.js';
import reportRoutes from './report.routes.js';

const router = Router();

// All examination endpoints require authenticated admin
router.use(authenticate);
router.use(authorize('admin'));

router.use('/grading-scales', gradingScaleRoutes);
router.use('/exam-types', examTypeRoutes);
router.use('/exams', examRoutes);
router.use('/marks', markRoutes);
router.use('/results', resultRoutes);
router.use('/reports', reportRoutes);

export default router;
