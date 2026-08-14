---
name: healthcare-autopilot
description: Orchestrator/router of the automated skill flows for the Healthcare ecosystem. Use when the user invokes "Antigravity", "autopilot", "automatiza", "fluxo de skills", or asks to run an automated pipeline (new module, migration, issue-to-feature, changelog, finalize/commit, review). Dispatches to the repo's project skills (go-module-gen, frontend-module-gen, migration-gen, issue-to-feature, healthcare-commit) and chains them into end-to-end pipelines.
---

# Healthcare Autopilot — Skill Flow Orchestrator

Personal control tower that turns high-level requests into chained skill flows. It runs in any repo that carries the Healthcare project skills (`.opencode/skills/`) or a flows registry (`.opencode/flows/registry.json`).

## Step 0 — Discover available flows

Prefer the `skills-flows` plugin tools when available: `list_skills` (registry of skills with descriptions), `list_flows` (flows do projeto) and `run_flow` (executa validações do flow). Cross-check with the repo's `.opencode/skills/` listing and load the target skill with the `skill` tool before executing its steps.

## Available pipelines

| Pipeline | Trigger phrase | Flow |
| --- | --- | --- |
| **Backend module** | "crie o módulo backend", "novo módulo Go" | `go-module-gen` → validate (`go build` + `go test` + `go vet`) → `healthcare-commit` |
| **Frontend module** | "crie o módulo frontend", "novo módulo React" | `frontend-module-gen` → validate (`npm run lint` + `npm run test` + `npm run build` + `npm run test:e2e`) → `healthcare-commit` |
| **Full feature** | "full-feature", "implementa de ponta a ponta", "feature completa" | Fase 1 `go-module-gen` (backend + testes unitários) → Fase 2 `frontend-module-gen` (frontend + testes Vitest + E2E Playwright) → validações completas (BE + FE + E2E) → `healthcare-commit` → abrir PR (`gh pr create`) |
| **Migration** | "crie a migration", "nova migration" | `migration-gen` → validação → `healthcare-commit` |
| **Issue to Feature** | "implemente a issue", "issue #N" | `issue-to-feature` → validações completas → `healthcare-commit` → abrir PR referenciando a issue |
| **Changelog** | "gera o changelog", "atualiza o changelog" | `node scripts/changelog.mjs` → `healthcare-commit` |
| **Finalize** | "commit e push", "publique", "finaliza" | `healthcare-commit` |
| **Review** | "revisa", "review", "code review" | run `go vet` + `npm run lint` (+ `node scripts/conventions-check.mjs`), then open the PR |

## Orchestration rules

1. Load the relevant project skill first and follow it exactly (its steps override this file).
2. Chain pipelines sequentially: scaffolding always ends with local validation, and validation always ends with commit+push (AGENTS.MD automatic commit rule).
3. If a step fails validation, stop, fix, and re-run the validation before proceeding.
4. Respect the strict conventions in AGENTS.MD / FRONTEND_GUIDELINES.md: zero comments, descriptive multi-word variables, RBAC registration in `backend/internal/app/policy/policy.go`, offline Playwright E2E with `page.route()`.
5. Always run the clarification step of the target skill before generating code; never assume fields or rules silently.
