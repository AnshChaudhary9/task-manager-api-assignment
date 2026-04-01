const {
  validateCreateTask,
  validateUpdateTask,
  validateListQuery,
  validateAssignTask,
} = require('../../src/utils/validators');

describe('validators', () => {
  describe('validateCreateTask', () => {
    it('returns null for valid payload', () => {
      expect(validateCreateTask({ title: 'ok' })).toBeNull();
    });

    it('rejects missing or invalid body', () => {
      expect(validateCreateTask(null)).toContain('JSON object');
      expect(validateCreateTask(undefined)).toContain('JSON object');
      expect(validateCreateTask([1])).toContain('JSON object');
    });

    it('rejects invalid title', () => {
      expect(validateCreateTask({ title: '' })).toContain('title');
      expect(validateCreateTask({ title: '  ' })).toContain('title');
      expect(validateCreateTask({})).toContain('title');
    });

    it('rejects invalid enums and dueDate', () => {
      expect(validateCreateTask({ title: 'a', status: 'nope' })).toContain('status');
      expect(validateCreateTask({ title: 'a', priority: 'urgent' })).toContain('priority');
      expect(validateCreateTask({ title: 'a', dueDate: 'not-a-date' })).toContain('dueDate');
    });

    it('allows null dueDate', () => {
      expect(validateCreateTask({ title: 'a', dueDate: null })).toBeNull();
    });
  });

  describe('validateUpdateTask', () => {
    it('returns null for empty object', () => {
      expect(validateUpdateTask({})).toBeNull();
    });

    it('rejects invalid body', () => {
      expect(validateUpdateTask(null)).toContain('JSON object');
      expect(validateUpdateTask([])).toContain('JSON object');
    });

    it('rejects invalid partial fields', () => {
      expect(validateUpdateTask({ title: '' })).toContain('title');
      expect(validateUpdateTask({ status: '' })).toContain('status');
      expect(validateUpdateTask({ priority: '' })).toContain('priority');
      expect(validateUpdateTask({ dueDate: 'bad' })).toContain('dueDate');
    });
  });

  describe('validateListQuery', () => {
    it('returns null for valid or empty query', () => {
      expect(validateListQuery({})).toBeNull();
      expect(validateListQuery({ status: 'todo', priority: 'low' })).toBeNull();
    });

    it('rejects invalid filters', () => {
      expect(validateListQuery({ status: 'x' })).toContain('status');
      expect(validateListQuery({ priority: 'x' })).toContain('priority');
      expect(validateListQuery({ page: '0' })).toContain('page');
      expect(validateListQuery({ limit: '0' })).toContain('limit');
    });
  });

  describe('validateAssignTask', () => {
    const validUuid = '550e8400-e29b-41d4-a716-446655440000';

    it('accepts valid UUID or null', () => {
      expect(validateAssignTask({ assigneeId: validUuid })).toBeNull();
      expect(validateAssignTask({ assigneeId: null })).toBeNull();
    });

    it('requires assigneeId key', () => {
      expect(validateAssignTask({})).toContain('assigneeId is required');
    });

    it('rejects invalid body or UUID', () => {
      expect(validateAssignTask(null)).toContain('JSON object');
      expect(validateAssignTask({ assigneeId: 'not-uuid' })).toContain('valid UUID');
      expect(validateAssignTask({ assigneeId: '' })).toBeTruthy();
    });
  });
});
