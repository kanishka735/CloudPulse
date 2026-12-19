import { Incident } from '../models/Incident.js';
import { ApiError } from '../utils/ApiError.js';

const sortableFields = ['createdAt', 'updatedAt', 'title', 'severity'];

function ensureValidId(id) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new ApiError(400, 'Incident ID must be a 24-character MongoDB ID.');
}

async function findOrFail(id) {
  ensureValidId(id);
  const incident = await Incident.findById(id);
  if (!incident) throw new ApiError(404, 'Incident not found.');
  return incident;
}

export async function createIncident(fields) {
  const incident = await Incident.create(fields);
  return incident;
}

export async function listIncidents(options) {
  const { search, status, severity, environment, assigneeEmail, page, limit, sortBy, order } = options;
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (environment) filter.environment = environment;
  if (assigneeEmail) filter['assignee.email'] = assigneeEmail;
  if (search) filter.$text = { $search: search };

  const safeSortBy = sortableFields.includes(sortBy) ? sortBy : 'updatedAt';
  const sort = { [safeSortBy]: order === 'asc' ? 1 : -1 };
  const [items, totalItems] = await Promise.all([
    Incident.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Incident.countDocuments(filter),
  ]);

  return { items, pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) } };
}

export async function getIncident(id) {
  return findOrFail(id);
}

export async function replaceIncident(id, fields) {
  const incident = await findOrFail(id);
  for (const field of ['title', 'description', 'service', 'environment', 'severity', 'reporter']) {
    incident[field] = fields[field];
  }
  incident.assignee = fields.assignee ?? null;
  await incident.save();
  return incident;
}

export async function patchIncident(id, fields) {
  const incident = await findOrFail(id);
  for (const [field, value] of Object.entries(fields)) incident[field] = value;
  await incident.save();
  return incident;
}

export async function updateIncidentStatus(id, status) {
  const incident = await findOrFail(id);
  incident.status = status;
  incident.resolvedAt = status === 'Resolved' ? (incident.resolvedAt ?? new Date()) : null;
  await incident.save();
  return incident;
}

export async function deleteIncident(id) {
  ensureValidId(id);
  const result = await Incident.findByIdAndDelete(id);
  if (!result) throw new ApiError(404, 'Incident not found.');
}
