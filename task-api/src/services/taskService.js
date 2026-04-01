const { v4: uuidv4 } = require('uuid');

let tasks = [];

const getAll = () => [...tasks];

const findById = (id) => tasks.find((t) => t.id === id);

/** Strict match — avoids substring bugs from String.prototype.includes */
const getByStatus = (status) => tasks.filter((t) => t.status === status);

const getByPriority = (priority) => tasks.filter((t) => t.priority === priority);

/**
 * Filter tasks by optional status and/or priority, then paginate with 1-based page index.
 * @param {{ status?: string, priority?: string, page?: number, limit?: number }} [options]
 * @returns {{ data: object[], total: number, page?: number, limit?: number }}
 */
const listTasks = (options = {}) => {
  const { status, priority, page: pageOpt, limit: limitOpt } = options;

  let result = [...tasks];

  if (status) {
    result = result.filter((t) => t.status === status);
  }
  if (priority) {
    result = result.filter((t) => t.priority === priority);
  }

  const total = result.length;

  const pageNum = pageOpt !== undefined ? Math.max(1, Number(pageOpt) || 1) : null;
  const limitNum = limitOpt !== undefined ? Math.min(100, Math.max(1, Number(limitOpt) || 10)) : null;

  if (pageNum !== null && limitNum !== null) {
    const offset = (pageNum - 1) * limitNum;
    return {
      data: result.slice(offset, offset + limitNum),
      total,
      page: pageNum,
      limit: limitNum,
    };
  }

  return { data: result, total };
};

/** @deprecated Prefer listTasks — kept for tests that call getPaginated directly */
const getPaginated = (page, limit) => {
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (pageNum - 1) * limitNum;
  return tasks.slice(offset, offset + limitNum);
};

const getStats = () => {
  const now = new Date();
  const counts = { todo: 0, in_progress: 0, done: 0 };
  let overdue = 0;

  tasks.forEach((t) => {
    if (counts[t.status] !== undefined) counts[t.status]++;
    if (t.dueDate && t.status !== 'done' && new Date(t.dueDate) < now) {
      overdue++;
    }
  });

  return { ...counts, overdue };
};

const create = ({
  title,
  description = '',
  status = 'todo',
  priority = 'medium',
  dueDate = null,
  assignee = null,
}) => {
  const task = {
    id: uuidv4(),
    title,
    description,
    status,
    priority,
    dueDate,
    assignee,
    completedAt: null,
    createdAt: new Date().toISOString(),
  };
  tasks.push(task);
  return task;
};

const update = (id, fields) => {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const updated = { ...tasks[index], ...fields };
  tasks[index] = updated;
  return updated;
};

const remove = (id) => {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return false;

  tasks.splice(index, 1);
  return true;
};

const completeTask = (id) => {
  const task = findById(id);
  if (!task) return null;

  const updated = {
    ...task,
    status: 'done',
    completedAt: new Date().toISOString(),
  };

  const index = tasks.findIndex((t) => t.id === id);
  tasks[index] = updated;
  return updated;
};

/**
 * Assign task to a person by display name (per assignment: PATCH body { assignee: string }).
 * Reassigning overwrites the previous name; same name is idempotent.
 * @param {string} id task id
 * @param {string} assignee non-empty trimmed name
 */
const assignTask = (id, assignee) => {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const name = assignee.trim();
  const updated = { ...tasks[index], assignee: name };
  tasks[index] = updated;
  return updated;
};

const _reset = () => {
  tasks = [];
};

module.exports = {
  getAll,
  findById,
  getByStatus,
  getByPriority,
  listTasks,
  getPaginated,
  getStats,
  create,
  update,
  remove,
  completeTask,
  assignTask,
  _reset,
};
