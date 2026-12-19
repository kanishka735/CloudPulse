import { ApiError } from '../utils/ApiError.js';

const enums = {
  environment: ['Production', 'Staging', 'Development'],
  severity: ['Low', 'Medium', 'High', 'Critical'],
  status: ['Open', 'Investigating', 'Resolved'],
};

const editableFields = ['title', 'description', 'service', 'environment', 'severity', 'reporter', 'assignee'];
const fieldRules = {
  title: { min: 5, max: 120 },
  description: { min: 10, max: 5_000 },
  service: { min: 2, max: 100 },
};

function fail(details) {
  throw new ApiError(400, 'Validation failed', details);
}

function validateContact(value, field, { required = false, optional = false } = {}) {
  if (value === undefined && !required) return value;
  if (value === null && optional) return null;
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail([{ field, message: `${field} must include a name and email.` }]);
  }

  const unknownFields = Object.keys(value).filter((key) => !['name', 'email'].includes(key));
  if (unknownFields.length) {
    fail(unknownFields.map((key) => ({ field: `${field}.${key}`, message: 'This field cannot be supplied.' })));
  }

  const name = typeof value.name === 'string' ? value.name.trim() : '';
  const email = typeof value.email === 'string' ? value.email.trim().toLowerCase() : '';
  const details = [];
  if (name.length < 2 || name.length > 80) {
    details.push({ field: `${field}.name`, message: 'Name must be between 2 and 80 characters.' });
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    details.push({ field: `${field}.email`, message: 'Enter a valid email address.' });
  }
  if (details.length) fail(details);
  return { name, email };
}

function validateFields(input, { partial = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    fail([{ field: 'body', message: 'Request body must be a JSON object.' }]);
  }

  const allowedFields = editableFields;
  const unknown = Object.keys(input).filter((field) => !allowedFields.includes(field));
  if (unknown.length) {
    fail(unknown.map((field) => ({ field, message: 'This field cannot be supplied.' })));
  }
  if (!Object.keys(input).length) fail([{ field: 'body', message: 'Provide at least one field to update.' }]);

  const fields = partial ? Object.keys(input) : editableFields.filter((field) => Object.hasOwn(input, field));
  const details = [];
  for (const field of partial ? fields : editableFields.filter((item) => item !== 'assignee')) {
    if (!Object.hasOwn(input, field)) {
      details.push({ field, message: 'This field is required.' });
      continue;
    }
    const value = input[field];
    if (fieldRules[field]) {
      if (typeof value !== 'string') {
        details.push({ field, message: 'Must be a string.' });
      } else {
        const normalized = value.trim();
        const { min, max } = fieldRules[field];
        if (normalized.length < min || normalized.length > max) {
          details.push({ field, message: `Must be between ${min} and ${max} characters.` });
        }
      }
    } else if (field === 'environment' || field === 'severity' || field === 'status') {
      if (!enums[field].includes(value)) {
        details.push({ field, message: `Must be one of: ${enums[field].join(', ')}.` });
      }
    }
  }
  if (details.length) fail(details);

  const result = {};
  for (const field of fields) {
    const value = input[field];
    if (fieldRules[field]) result[field] = value.trim();
    else if (field === 'reporter') result[field] = validateContact(value, field, { required: true });
    else if (field === 'assignee') result[field] = validateContact(value, field, { optional: true });
    else result[field] = value;
  }

  if (Object.hasOwn(result, 'assignee') && result.assignee === undefined) result.assignee = null;
  return result;
}

export function validateCreateIncident(request, _response, next) {
  try {
    request.validatedBody = validateFields(request.body);
    next();
  } catch (error) {
    next(error);
  }
}

export function validateReplaceIncident(request, _response, next) {
  try {
    request.validatedBody = validateFields(request.body);
    next();
  } catch (error) {
    next(error);
  }
}

export function validatePatchIncident(request, _response, next) {
  try {
    request.validatedBody = validateFields(request.body, { partial: true });
    next();
  } catch (error) {
    next(error);
  }
}

export function validateStatus(request, _response, next) {
  try {
    const { status } = request.body ?? {};
    const extraFields = Object.keys(request.body ?? {}).filter((field) => field !== 'status');
    if (extraFields.length) fail(extraFields.map((field) => ({ field, message: 'This field cannot be supplied.' })));
    if (!enums.status.includes(status)) fail([{ field: 'status', message: `Must be one of: ${enums.status.join(', ')}.` }]);
    request.validatedBody = { status };
    next();
  } catch (error) {
    next(error);
  }
}

export function getIncidentId(request) {
  if (!/^[a-f\d]{24}$/i.test(request.params.id)) {
    throw new ApiError(400, 'Incident ID must be a 24-character MongoDB ID.');
  }
  return request.params.id;
}

export function parseIncidentQuery(query) {
  const allowed = ['search', 'status', 'severity', 'environment', 'assigneeEmail', 'page', 'limit', 'sortBy', 'order'];
  const unknown = Object.keys(query).filter((key) => !allowed.includes(key));
  if (unknown.length) fail(unknown.map((field) => ({ field, message: 'Unsupported query parameter.' })));

  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 20);
  if (!Number.isInteger(page) || page < 1) fail([{ field: 'page', message: 'Page must be a positive integer.' }]);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) fail([{ field: 'limit', message: 'Limit must be between 1 and 100.' }]);

  for (const field of ['status', 'severity', 'environment']) {
    if (query[field] && !enums[field].includes(query[field])) {
      fail([{ field, message: `Must be one of: ${enums[field].join(', ')}.` }]);
    }
  }
  if (query.search && query.search.length > 120) fail([{ field: 'search', message: 'Search must be 120 characters or fewer.' }]);
  if (query.assigneeEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(query.assigneeEmail)) {
    fail([{ field: 'assigneeEmail', message: 'Enter a valid email address.' }]);
  }
  const sortBy = query.sortBy ?? 'updatedAt';
  if (!['createdAt', 'updatedAt', 'title', 'severity'].includes(sortBy)) {
    fail([{ field: 'sortBy', message: 'Unsupported sort field.' }]);
  }
  const order = query.order ?? 'desc';
  if (!['asc', 'desc'].includes(order)) fail([{ field: 'order', message: 'Order must be asc or desc.' }]);

  return { search: query.search?.trim(), status: query.status, severity: query.severity, environment: query.environment,
    assigneeEmail: query.assigneeEmail?.trim().toLowerCase(), page, limit, sortBy, order };
}
