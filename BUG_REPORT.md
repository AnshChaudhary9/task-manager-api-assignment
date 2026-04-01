# Bug report

This document lists bugs found in the original codebase (before fixes), where they lived, how they were found, and how they were addressed.

---

## Bug 1: Pagination used the wrong offset for page number

**Expected:**  
With 1-based `page` (e.g. `page=1`, `limit=10`), the first page should return tasks at indices `0–9`.

**Actual:**  
`getPaginated` computed `offset = page * limit`, so `page=1` skipped the first `limit` tasks entirely.

**How I discovered it:**  
While writing unit tests for pagination, the first page did not include the first created task; expected items `0–limit-1` were shifted by one page.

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

**How I discovered it:**  
Code review of `getByStatus` plus a unit test using a partial/substring `status` value showed incorrect matches.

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

**How I discovered it:**  
Integration test: create a `high` priority task, complete it, and assert priority — it failed because priority became `medium`.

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

**How I discovered it:**  
Reading `validators.js` and trying edge-case requests (e.g. malformed body types) showed unsafe property access.

**Where:**  
`task-api/src/utils/validators.js`.

**Fix:**  
Reject non-plain objects up front (`null`, arrays, wrong type) with a single error message.

---

### Primary fix called out for the assignment

The **pagination offset** bug (Bug 1) is the clearest correctness defect for list endpoints and is fully covered by tests after the fix.

---

## PATCH `/tasks/:id/assign` — design choices (assignment Part C)

Per **ASSIGNMENT.md**, body is `{ "assignee": "string" }` (a **name** stored on the task).

| Case | Behavior |
|------|----------|
| Empty `assignee` or whitespace-only | `400` — name must be non-empty after trim |
| Task already assigned | `200` with updated task — **reassign overwrites** the previous name (explicit, predictable) |
| Missing task | `404` |
| Same assignee assigned again | `200` — idempotent |
