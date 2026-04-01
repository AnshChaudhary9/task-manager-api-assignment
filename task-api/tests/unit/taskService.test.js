const taskService = require('../../src/services/taskService');

describe('taskService', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('getAll & create', () => {
    it('returns empty array when no tasks', () => {
      expect(taskService.getAll()).toEqual([]);
    });

    it('creates a task with defaults and returns it', () => {
      const t = taskService.create({ title: 'A' });
      expect(t.id).toBeDefined();
      expect(t.title).toBe('A');
      expect(t.description).toBe('');
      expect(t.status).toBe('todo');
      expect(t.priority).toBe('medium');
      expect(t.dueDate).toBeNull();
      expect(t.completedAt).toBeNull();
      expect(t.createdAt).toBeDefined();
      expect(taskService.getAll()).toHaveLength(1);
    });

    it('creates a task with all fields', () => {
      const t = taskService.create({
        title: 'B',
        description: 'desc',
        status: 'in_progress',
        priority: 'high',
        dueDate: '2026-12-01T00:00:00.000Z',
      });
      expect(t.status).toBe('in_progress');
      expect(t.priority).toBe('high');
      expect(t.dueDate).toBe('2026-12-01T00:00:00.000Z');
    });
  });

  describe('findById', () => {
    it('returns undefined for unknown id', () => {
      expect(taskService.findById('missing')).toBeUndefined();
    });

    it('returns task by id', () => {
      const created = taskService.create({ title: 'x' });
      expect(taskService.findById(created.id)).toEqual(created);
    });
  });

  describe('getByStatus', () => {
    it('matches status with strict equality (not substring)', () => {
      taskService.create({ title: '1', status: 'todo' });
      taskService.create({ title: '2', status: 'in_progress' });
      taskService.create({ title: '3', status: 'done' });

      expect(taskService.getByStatus('todo')).toHaveLength(1);
      expect(taskService.getByStatus('in_progress')).toHaveLength(1);
      // substring "in" must NOT match in_progress
      expect(taskService.getByStatus('in')).toHaveLength(0);
    });
  });

  describe('getByPriority', () => {
    it('filters by priority', () => {
      taskService.create({ title: 'a', priority: 'low' });
      taskService.create({ title: 'b', priority: 'high' });
      expect(taskService.getByPriority('high')).toHaveLength(1);
    });
  });

  describe('listTasks', () => {
    beforeEach(() => {
      taskService.create({ title: 't1', status: 'todo', priority: 'low' });
      taskService.create({ title: 't2', status: 'todo', priority: 'high' });
      taskService.create({ title: 't3', status: 'done', priority: 'medium' });
    });

    it('returns all tasks with total when no filters', () => {
      const { data, total } = taskService.listTasks();
      expect(total).toBe(3);
      expect(data).toHaveLength(3);
    });

    it('filters by status and priority together', () => {
      const { data, total } = taskService.listTasks({ status: 'todo', priority: 'high' });
      expect(total).toBe(1);
      expect(data[0].title).toBe('t2');
    });

    it('paginates with 1-based page and correct offset', () => {
      const p1 = taskService.listTasks({ page: 1, limit: 2 });
      expect(p1.data).toHaveLength(2);
      expect(p1.total).toBe(3);
      expect(p1.page).toBe(1);
      expect(p1.limit).toBe(2);

      const p2 = taskService.listTasks({ page: 2, limit: 2 });
      expect(p2.data).toHaveLength(1);
      expect(p2.page).toBe(2);
    });

    it('clamps page to at least 1 and limit to max 100', () => {
      taskService._reset();
      for (let i = 0; i < 5; i += 1) {
        taskService.create({ title: `x${i}` });
      }
      const r = taskService.listTasks({ page: 0, limit: 2 });
      expect(r.page).toBe(1);
      const r2 = taskService.listTasks({ page: 1, limit: 500 });
      expect(r2.limit).toBe(100);
    });
  });

  describe('getPaginated (legacy)', () => {
    it('uses 1-based page semantics via listTasks equivalence', () => {
      taskService.create({ title: 'a' });
      taskService.create({ title: 'b' });
      const slice = taskService.getPaginated(1, 1);
      expect(slice).toHaveLength(1);
      expect(slice[0].title).toBe('a');
    });
  });

  describe('getStats', () => {
    it('counts statuses and overdue non-done tasks', () => {
      const past = new Date(Date.now() - 86400000).toISOString();
      taskService.create({ title: 'a', status: 'todo' });
      taskService.create({ title: 'b', status: 'in_progress', dueDate: past });
      taskService.create({ title: 'c', status: 'done', dueDate: past });

      const s = taskService.getStats();
      expect(s.todo).toBe(1);
      expect(s.in_progress).toBe(1);
      expect(s.done).toBe(1);
      expect(s.overdue).toBe(1);
    });
  });

  describe('update', () => {
    it('returns null when id missing', () => {
      expect(taskService.update('nope', { title: 'z' })).toBeNull();
    });

    it('merges fields', () => {
      const t = taskService.create({ title: 'orig' });
      const u = taskService.update(t.id, { title: 'new', status: 'done' });
      expect(u.title).toBe('new');
      expect(u.status).toBe('done');
    });
  });

  describe('remove', () => {
    it('returns false when missing', () => {
      expect(taskService.remove('x')).toBe(false);
    });

    it('removes and returns true', () => {
      const t = taskService.create({ title: 'x' });
      expect(taskService.remove(t.id)).toBe(true);
      expect(taskService.getAll()).toHaveLength(0);
    });
  });

  describe('completeTask', () => {
    it('returns null when missing', () => {
      expect(taskService.completeTask('x')).toBeNull();
    });

    it('sets status done and completedAt without changing priority', () => {
      const t = taskService.create({ title: 'p', priority: 'high' });
      const done = taskService.completeTask(t.id);
      expect(done.status).toBe('done');
      expect(done.priority).toBe('high');
      expect(done.completedAt).toBeDefined();
    });
  });

  describe('assignTask', () => {
    const userId = '550e8400-e29b-41d4-a716-446655440000';

    it('returns null when task missing', () => {
      expect(taskService.assignTask('not-a-uuid', userId)).toBeNull();
    });

    it('sets assigneeId and allows unassign with null', () => {
      const t = taskService.create({ title: 'a' });
      expect(t.assigneeId).toBeNull();

      const assigned = taskService.assignTask(t.id, userId);
      expect(assigned.assigneeId).toBe(userId);

      const cleared = taskService.assignTask(t.id, null);
      expect(cleared.assigneeId).toBeNull();
    });
  });
});
