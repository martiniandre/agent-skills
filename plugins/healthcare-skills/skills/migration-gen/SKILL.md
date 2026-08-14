---
name: migration-gen
description: Creates a new numbered SQL migration pair (up/down) in backend/migrations following the golang-migrate naming convention, with reversible DDL. Use when the user says "crie a migration", "nova migration", "migration para", or triggers the Antigravity migration flow.
---

# SQL Migration Generator

Create a new migration pair under `backend/migrations/` following the golang-migrate convention used across the Healthcare monorepo.

## Step 0 — Clarification (MANDATORY)

Identify the target table(s), the schema change and whether it is reversible. If anything is unclear, ask the user and wait for the answer. Never assume silently.

## Step 1 — Find the next sequence number

List the existing migrations:

```bash
ls backend/migrations/
```

Pick `NNN` as the next sequential number after the highest existing one (e.g. highest is `014_foo.up.sql`, next is `015`).

## Step 2 — Create the up migration

Create `backend/migrations/{NNN}_{snake_case_name}.up.sql`:

```sql
-- requires POSTGRES

CREATE TABLE IF NOT EXISTS {table_name} (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_{table_name}_{column} ON {table_name} ({column});
```

Use only the SQL dialect supported by the project. Keep DDL reversible.

## Step 3 — Create the down migration

Create `backend/migrations/{NNN}_{snake_case_name}.down.sql` that reverses the up migration exactly:

```sql
DROP INDEX IF EXISTS idx_{table_name}_{column};
DROP TABLE IF EXISTS {table_name};
```

Every `CREATE` in the up file must have the matching `DROP` in the down file.

## Validation commands

```bash
cd backend
go build ./...
go vet ./...
```

If a migration tool is configured, dry-run it against the local database when available.

## Definition of Done

- [ ] Sequence number is the next one after the highest existing.
- [ ] `{NNN}_{snake_case_name}.up.sql` and `.down.sql` created.
- [ ] Down migration fully reverses the up migration.
- [ ] No single-letter variables in any generated SQL names; descriptive snake_case only.
- [ ] Zero comments in generated code.
