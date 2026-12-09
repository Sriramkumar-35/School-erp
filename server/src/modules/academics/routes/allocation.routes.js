import { Router } from 'express';
import {
  createAllocation,
  getAllocations,
  updateAllocation,
  deleteAllocation
} from '../controllers/allocation.controller.js';
import {
  createAllocationSchema,
  updateAllocationSchema,
  allocationQuerySchema
} from '../validators/allocation.validator.js';
import validate from '../../../middleware/validate.js';

const router = Router();

router.get('/', validate(allocationQuerySchema, 'query'), getAllocations);
router.post('/', validate(createAllocationSchema, 'body'), createAllocation);
router.put('/:id', validate(updateAllocationSchema, 'body'), updateAllocation);
router.delete('/:id', deleteAllocation);

export default router;
