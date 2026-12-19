# Specs

Each folder is one small feature. Specs say what to build; permanent rules
live in the other files of `docs/`.

## Files in each spec
- `requirements.md`: goal, scope and acceptance criteria (what and why).
- `design.md`: technical approach (tables, endpoints, flows).
- `tasks.md`: small ordered checklist; each task can be done and tested alone.

## Rules for the agent
- Read only the spec of the current task, plus the docs listed in AGENTS.md.
- Follow `tasks.md` in order, one task at a time. Tick the checkbox when
  a task is done.
- Do not implement anything outside the spec's scope.
- If the spec is unclear, incomplete or contradicts the code, stop and ask.
- When a spec is finished: update its status below, update `README.md` if
  needed (see docs/readme-maintenance.md), and move lasting rules into the
  permanent docs.

## Status
Draft, approved, in progress, done.

| Spec | Status |
|------|--------|
| 001-database-connection | done |
| 002-user-entity | done |
| 003-exception-filter | done |
| 004-auth-register-login | approved |
| 005-token-validation-and-guards | done |
| 006-products-admin-crud | in progress |
| 007-products-catalog-queries | draft |