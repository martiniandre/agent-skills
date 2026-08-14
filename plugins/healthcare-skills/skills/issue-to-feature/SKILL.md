---
name: issue-to-feature
description: Turns a GitHub issue into a complete feature: reads the issue with gh, creates a branch, scaffolds backend/frontend modules, registers RBAC endpoints, validates and opens a PR referencing the issue. Use when the user says "implemente a issue", "issue-to-feature", "issue #N", or triggers the Antigravity issue flow.
---

# Issue to Feature

Turns a GitHub issue into a shipped feature end-to-end, following the AGENTS.MD automatic commit rule and the Healthcare conventions.

## Step 0 — Clarification (MANDATORY)

Read the issue first and confirm scope before writing any code. If the issue is ambiguous about fields, rules, integrations or expected behavior, ask the user and wait for the answer.

## Step 1 — Read the issue

```bash
gh issue view {issueNumber} --json title,body,labels,assignees
```

Derive the feature scope from the title and body. Identify whether the change touches backend, frontend, or both.

## Step 2 — Create the branch

```bash
git checkout -b feature/{issue-kebab-name}
```

Use the issue title converted to kebab-case, prefixed with the issue number when useful (e.g. `feature/42-patient-history`).

## Step 3 — Scaffold the modules

- Backend scope: load the `go-module-gen` skill and execute it for the domain(s) in the issue.
- Frontend scope: load the `frontend-module-gen` skill and execute it for the module(s) in the issue.
- Both: run the phases in order (backend first, then frontend), exactly as the `full-feature` flow does.

## Step 4 — Register RBAC (MANDATORY)

Register every new endpoint in `backend/internal/app/policy/policy.go` (`grpcMethodRoles` / `httpRouteRoles`). Endpoints not registered are blocked by default.

## Step 5 — Validate local integrity

Backend changed:

```bash
cd backend
go build ./...
go vet ./...
go test -v ./internal/...
```

Frontend changed:

```bash
cd frontend
npm run lint
npm run test
npm run build
npm run test:e2e
```

Fix any failure before proceeding.

## Step 6 — Commit and push

Follow the `healthcare-commit` skill: stage with `git add .`, commit with Conventional Commits (`feat({scope}): ...` referencing the issue) and push immediately.

## Step 7 — Open the PR

```bash
gh pr create --base main --head {branch-name} --title "feat({scope}): {issue title}" --body "Closes #{issueNumber}"
```

Fill the standard PR template from `.github/pull_request_template.md`.

## Definition of Done

- [ ] Branch `feature/{issue-kebab-name}` created from main.
- [ ] Backend/frontend modules scaffolded with their mandatory unit tests.
- [ ] Every endpoint registered in `policy.go` (RBAC) — else it is blocked.
- [ ] Build/tests/vet/lint clean on the changed areas.
- [ ] Conventional Commit referencing the issue.
- [ ] PR opened against main with the standard template.
