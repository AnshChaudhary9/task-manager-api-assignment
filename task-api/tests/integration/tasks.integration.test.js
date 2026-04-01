const request = require('supertest');
const app = require('../../src/app');
const taskService = require('../../src/services/taskService');

describe('Tasks API (integration)', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('GET /tasks/stats', () => {
    it('returns stats envelope', async () => {
      taskService.create({ title: 'a', status: 'todo' });
      const res = await request(app).get('/tasks/stats').expect(200);
      expect(res.body).toEqual({
        data: expect.objectContaining({
          todo: 1,
          in_progress: 0,
          done: 0,
          overdue: 0,
        }),
      });
    });
  });

  describe('GET /tasks', () => {
    it('returns all tasks with meta.total', async () => {
      taskService.create({ title: 'one' });
      taskService.create({ title: 'two' });
      const res = await request(app).get('/tasks').expect(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.meta).toEqual({ total: 2 });
    });

    it('filters by status', async () => {
      taskService.create({ title: 'a', status: 'todo' });
      taskService.create({ title: 'b', status: 'done' });
      const res = await request(app).get('/tasks').query({ status: 'done' }).expect(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.meta.total).toBe(1);
      expect(res.body.data[0].title).toBe('b');
    });

    it('filters by priority (feature)', async () => {
      taskService.create({ title: 'low', priority: 'low' });
      taskService.create({ title: 'hi', priority: 'high' });
      const res = await request(app).get('/tasks').query({ priority: 'high' }).expect(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].title).toBe('hi');
    });

    it('combines status, priority, and pagination', async () => {
      taskService.create({ title: 'a', status: 'todo', priority: 'high' });
      taskService.create({ title: 'b', status: 'todo', priority: 'high' });
      taskService.create({ title: 'c', status: 'done', priority: 'high' });
      const res = await request(app)
        .get('/tasks')
        .query({ status: 'todo', priority: 'high', page: 1, limit: 1 })
        .expect(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.meta).toMatchObject({ total: 2, page: 1, limit: 1 });
    });

    it('paginates with defaults when only page is set', async () => {
      for (let i = 0; i < 3; i += 1) {
        taskService.create({ title: `t${i}` });
      }
      const res = await request(app).get('/tasks').query({ page: 2 }).expect(200);
      expect(res.body.meta).toMatchObject({ page: 2, limit: 10, total: 3 });
    });

    it('rejects invalid status query', async () => {
      const res = await request(app).get('/tasks').query({ status: 'invalid' }).expect(400);
      expect(res.body.error).toContain('status must be one of');
    });

    it('rejects invalid priority query', async () => {
      const res = await request(app).get('/tasks').query({ priority: 'urgent' }).expect(400);
      expect(res.body.error).toContain('priority must be one of');
    });

    it('rejects invalid page', async () => {
      await request(app).get('/tasks').query({ page: 0 }).expect(400);
    });
  });

  describe('POST /tasks', () => {
    it('201 and returns data envelope', async () => {
      const res = await request(app)
        .post('/tasks')
        .send({ title: 'New', priority: 'low' })
        .expect(201);
      expect(res.body.data.title).toBe('New');
      expect(res.body.data.priority).toBe('low');
    });

    it('400 when title missing', async () => {
      const res = await request(app).post('/tasks').send({}).expect(400);
      expect(res.body.error).toBeTruthy();
    });

    it('400 when body is not a plain object', async () => {
      const res = await request(app).post('/tasks').send([1, 2]).expect(400);
      expect(res.body.error).toContain('JSON object');
    });
  });

  describe('PUT /tasks/:id', () => {
    it('updates task', async () => {
      const t = taskService.create({ title: 'old' });
      const res = await request(app)
        .put(`/tasks/${t.id}`)
        .send({ title: 'new' })
        .expect(200);
      expect(res.body.data.title).toBe('new');
    });

    it('404 for unknown id', async () => {
      await request(app)
        .put('/tasks/00000000-0000-4000-8000-000000000000')
        .send({ title: 'x' })
        .expect(404);
    });

    it('400 for invalid update body', async () => {
      const t = taskService.create({ title: 'a' });
      const res = await request(app).put(`/tasks/${t.id}`).send({ title: '' }).expect(400);
      expect(res.body.error).toBeTruthy();
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('204 when deleted', async () => {
      const t = taskService.create({ title: 'x' });
      await request(app).delete(`/tasks/${t.id}`).expect(204);
    });

    it('404 when missing', async () => {
      await request(app).delete('/tasks/not-a-real-id').expect(404);
    });
  });

  describe('PATCH /tasks/:id/complete', () => {
    it('completes task and preserves priority', async () => {
      const t = taskService.create({ title: 'job', priority: 'high' });
      const res = await request(app).patch(`/tasks/${t.id}/complete`).expect(200);
      expect(res.body.data.status).toBe('done');
      expect(res.body.data.priority).toBe('high');
    });

    it('404 when missing', async () => {
      await request(app).patch('/tasks/missing-id/complete').expect(404);
    });
  });

  describe('PATCH /tasks/:id/assign', () => {
    const assigneeId = '550e8400-e29b-41d4-a716-446655440000';

    it('assigns task and returns data envelope', async () => {
      const t = taskService.create({ title: 'assign me' });
      const res = await request(app)
        .patch(`/tasks/${t.id}/assign`)
        .send({ assigneeId })
        .expect(200);
      expect(res.body.data.assigneeId).toBe(assigneeId);
    });

    it('unassigns with null', async () => {
      const t = taskService.create({ title: 'x' });
      await request(app).patch(`/tasks/${t.id}/assign`).send({ assigneeId }).expect(200);
      const res = await request(app)
        .patch(`/tasks/${t.id}/assign`)
        .send({ assigneeId: null })
        .expect(200);
      expect(res.body.data.assigneeId).toBeNull();
    });

    it('400 when assigneeId missing', async () => {
      const t = taskService.create({ title: 'y' });
      const res = await request(app).patch(`/tasks/${t.id}/assign`).send({}).expect(400);
      expect(res.body.error).toContain('assigneeId');
    });

    it('400 when assigneeId is not a valid UUID', async () => {
      const t = taskService.create({ title: 'z' });
      await request(app)
        .patch(`/tasks/${t.id}/assign`)
        .send({ assigneeId: 'nope' })
        .expect(400);
    });

    it('404 when task missing', async () => {
      await request(app)
        .patch('/tasks/00000000-0000-4000-8000-000000000000/assign')
        .send({ assigneeId })
        .expect(404);
    });
  });
});
