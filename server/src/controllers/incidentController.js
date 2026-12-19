import {
  createIncident as create,
  deleteIncident as remove,
  getIncident as getOne,
  listIncidents as list,
  patchIncident as patch,
  replaceIncident as replace,
  updateIncidentStatus,
} from '../services/incidentService.js';
import { parseIncidentQuery } from '../validators/incidentValidators.js';

export async function createIncident(request, response) {
  const data = await create(request.validatedBody);
  response.status(201).json({ data });
}

export async function listIncidents(request, response) {
  const result = await list(parseIncidentQuery(request.query));
  response.json({ data: result.items, pagination: result.pagination });
}

export async function getIncident(request, response) {
  const data = await getOne(request.params.id);
  response.json({ data });
}

export async function replaceIncident(request, response) {
  const data = await replace(request.params.id, request.validatedBody);
  response.json({ data });
}

export async function patchIncident(request, response) {
  const data = await patch(request.params.id, request.validatedBody);
  response.json({ data });
}

export async function changeIncidentStatus(request, response) {
  const data = await updateIncidentStatus(request.params.id, request.validatedBody.status);
  response.json({ data });
}

export async function deleteIncident(request, response) {
  await remove(request.params.id);
  response.status(204).end();
}
