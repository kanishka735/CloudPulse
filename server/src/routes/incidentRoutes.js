import { Router } from 'express';
import {
  changeIncidentStatus,
  createIncident,
  deleteIncident,
  getIncident,
  listIncidents,
  patchIncident,
  replaceIncident,
} from '../controllers/incidentController.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  validateCreateIncident,
  validatePatchIncident,
  validateReplaceIncident,
  validateStatus,
} from '../validators/incidentValidators.js';

const incidentRoutes = Router();
incidentRoutes.get('/', requireDatabase, asyncHandler(listIncidents));
incidentRoutes.post('/', validateCreateIncident, requireDatabase, asyncHandler(createIncident));
incidentRoutes.get('/:id', requireDatabase, asyncHandler(getIncident));
incidentRoutes.put('/:id', validateReplaceIncident, requireDatabase, asyncHandler(replaceIncident));
incidentRoutes.patch('/:id/status', validateStatus, requireDatabase, asyncHandler(changeIncidentStatus));
incidentRoutes.patch('/:id', validatePatchIncident, requireDatabase, asyncHandler(patchIncident));
incidentRoutes.delete('/:id', requireDatabase, asyncHandler(deleteIncident));

export default incidentRoutes;
