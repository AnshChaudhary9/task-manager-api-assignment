const { validate: isUuid } = require('uuid');

const VALID_STATUSES = ['todo', 'in_progress', 'done'];
const VALID_PRIORITIES = ['low', 'medium', 'high'];

const validateCreateTask = (body) => {
  if (body == null || typeof body !== 'object' || Array.isArray(body)) {
    return 'request body must be a JSON object';
  }
  if (!body.title || typeof body.title !== 'string' || body.title.trim() === '') {
    return 'title is required and must be a non-empty string';
  }
  if (body.status && !VALID_STATUSES.includes(body.status)) {
    return `status must be one of: ${VALID_STATUSES.join(', ')}`;
  }
  if (body.priority && !VALID_PRIORITIES.includes(body.priority)) {
    return `priority must be one of: ${VALID_PRIORITIES.join(', ')}`;
  }
  if (body.dueDate != null && body.dueDate !== '' && isNaN(Date.parse(body.dueDate))) {
    return 'dueDate must be a valid ISO date string';
  }
  return null;
};

const validateUpdateTask = (body) => {
  if (body == null || typeof body !== 'object' || Array.isArray(body)) {
    return 'request body must be a JSON object';
  }
  if (body.title !== undefined && (typeof body.title !== 'string' || body.title.trim() === '')) {
    return 'title must be a non-empty string';
  }
  if (body.status !== undefined) {
    if (body.status === '' || !VALID_STATUSES.includes(body.status)) {
      return `status must be one of: ${VALID_STATUSES.join(', ')}`;
    }
  }
  if (body.priority !== undefined) {
    if (body.priority === '' || !VALID_PRIORITIES.includes(body.priority)) {
      return `priority must be one of: ${VALID_PRIORITIES.join(', ')}`;
    }
  }
  if (body.dueDate != null && body.dueDate !== '' && isNaN(Date.parse(body.dueDate))) {
    return 'dueDate must be a valid ISO date string';
  }
  return null;
};

/** Query params for GET /tasks */
const validateListQuery = (query) => {
  const { status, priority, page, limit } = query || {};

  if (status !== undefined && status !== '' && !VALID_STATUSES.includes(status)) {
    return `status must be one of: ${VALID_STATUSES.join(', ')}`;
  }
  if (priority !== undefined && priority !== '' && !VALID_PRIORITIES.includes(priority)) {
    return `priority must be one of: ${VALID_PRIORITIES.join(', ')}`;
  }
  if (page !== undefined && page !== '' && (Number.isNaN(Number(page)) || Number(page) < 1)) {
    return 'page must be a positive integer';
  }
  if (limit !== undefined && limit !== '' && (Number.isNaN(Number(limit)) || Number(limit) < 1)) {
    return 'limit must be a positive integer';
  }
  return null;
};

/** Body for PATCH /tasks/:id/assign — assigneeId required; use null to unassign */
const validateAssignTask = (body) => {
  if (body == null || typeof body !== 'object' || Array.isArray(body)) {
    return 'request body must be a JSON object';
  }
  if (!('assigneeId' in body)) {
    return 'assigneeId is required (use null to unassign)';
  }
  if (body.assigneeId === null) {
    return null;
  }
  if (typeof body.assigneeId !== 'string' || body.assigneeId.trim() === '') {
    return 'assigneeId must be a non-empty UUID string or null';
  }
  if (!isUuid(body.assigneeId)) {
    return 'assigneeId must be a valid UUID';
  }
  return null;
};

module.exports = {
  validateCreateTask,
  validateUpdateTask,
  validateListQuery,
  validateAssignTask,
  VALID_STATUSES,
  VALID_PRIORITIES,
};
