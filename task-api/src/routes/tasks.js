const express = require('express');
const router = express.Router();
const taskService = require('../services/taskService');
const {
  validateCreateTask,
  validateUpdateTask,
  validateListQuery,
  validateAssignTask,
} = require('../utils/validators');

router.get('/stats', (req, res) => {
  const stats = taskService.getStats();
  res.json({ data: stats });
});

router.get('/', (req, res) => {
  const qErr = validateListQuery(req.query);
  if (qErr) {
    return res.status(400).json({ error: qErr });
  }

  const { status, priority, page, limit } = req.query;
  const hasPagination = page !== undefined || limit !== undefined;

  const result = taskService.listTasks({
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
    ...(hasPagination ? { page: page ?? 1, limit: limit ?? 10 } : {}),
  });

  const { data, total, page: p, limit: l } = result;
  const meta = hasPagination ? { total, page: p, limit: l } : { total };
  return res.json({ data, meta });
});

router.post('/', (req, res) => {
  const error = validateCreateTask(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const task = taskService.create(req.body);
  res.status(201).json({ data: task });
});

router.put('/:id', (req, res) => {
  const error = validateUpdateTask(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const task = taskService.update(req.params.id, req.body);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.json({ data: task });
});

router.delete('/:id', (req, res) => {
  const deleted = taskService.remove(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.status(204).send();
});

router.patch('/:id/assign', (req, res) => {
  const err = validateAssignTask(req.body);
  if (err) {
    return res.status(400).json({ error: err });
  }

  const task = taskService.assignTask(req.params.id, req.body.assigneeId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.json({ data: task });
});

router.patch('/:id/complete', (req, res) => {
  const task = taskService.completeTask(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  res.json({ data: task });
});

module.exports = router;
