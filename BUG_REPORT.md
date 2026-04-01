# Bug report

This document lists bugs found in the original codebase (before fixes), where they lived, and how they were addressed.

---

## Bug 1: Pagination used the wrong offset for page number

**Expected:**  
With 1-based `page` (e.g. `page=1`, `limit=10`), the first page should return tasks at indices `0–9`.

**Actual:**  
`getPaginated` computed `offset = page * limit`, so `page=1` skipped the first `limit` tasks entirely.

**Where:**  
`task-api/src/services/taskService.js` — pagination helper (now fixed inside `listTasks` / `getPaginated`).

**Fix:**  
Use `(page - 1) * limit` for 1-based page indexing.

---

## Bug 2: Status filter used substring matching

**Expected:**  
`GET /tasks?status=todo` should return only tasks whose `status` is exactly `todo`.

**Actual:**  
Filtering used `t.status.includes(status)`. For string `status`, that is substring search (e.g. a mistaken or malicious `status` value could match unintended tasks).

**Where:**  
`task-api/src/services/taskService.js` — `getByStatus` (and list filtering).

**Fix:**  
Compare with strict equality: `t.status === status`.

---

## Bug 3: Completing a task reset priority to `"medium"`

**Expected:**  
`PATCH /tasks/:id/complete` should mark the task done and set `completedAt` without changing unrelated fields like `priority`.

**Actual:**  
`completeTask` always set `priority: 'medium'`, overwriting `low` / `high`.

**Where:**  
`task-api/src/services/taskService.js` — `completeTask`.

**Fix:**  
Spread the existing task and only update `status` and `completedAt`; preserve `priority` (and other fields).

---

## Bug 4: Validators assumed `req.body` was always an object

**Expected:**  
Invalid or missing JSON bodies should return a clear `400` without throwing.

**Actual:**  
`validateCreateTask` / `validateUpdateTask` accessed `body.title` etc. without guarding against `undefined` or non-objects, which could throw at runtime.

**Where:**  
`task-api/src/utils/validators.js`.

**Fix:**  
Reject non-plain objects up front (`null`, arrays, wrong type) with a single error message.

---

### Primary fix called out for the assignment

The **pagination offset** bug (Bug 1) is the clearest correctness defect for list endpoints and is fully covered by tests after the fix.
