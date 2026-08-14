# agent-skills

Curated agent skills and reusable automation built for the Healthcare monorepo (Go + React/Vite). Compatible with Codex, opencode, and Claude Code skill formats.

## Skills

| Skill | Description |
| --- | --- |
| [healthcare-autopilot](healthcare-autopilot/) | Orchestrator/router that chains project skills into end-to-end pipelines (module generation, migration, commit, review). |
| [go-module-gen](go-module-gen/) | Scaffolds a new Go gRPC backend domain module (Hexagonal Architecture, FHIR/PostgreSQL, RBAC, unit tests). |
| [frontend-module-gen](frontend-module-gen/) | Scaffolds a new React (Vite + TypeScript) domain module (TanStack Query, Zod forms, Vitest + offline Playwright E2E). |
| [healthcare-commit](healthcare-commit/) | Validates local integrity and publishes work with Conventional Commits v1.0.0 (commit + push). |

## Automation

| Piece | Location | What it does |
| --- | --- | --- |
| Plugin | [plugins/skills-flows.ts](plugins/skills-flows.ts) | opencode global plugin exposing `list_skills`, `create_skill`, `validate_skills`, `list_flows`, `run_flow`. |
| Flows registry | [flows/registry.json](flows/registry.json) | Declarative automation flows (backend-module, frontend-module, full-feature, finalize, review). |
| Conventions check | [scripts/conventions-check.mjs](scripts/conventions-check.mjs) | Gate for zero comments + descriptive variables (Go/TS); `--files` and `--strict` flags. |
| Changelog | [scripts/changelog.mjs](scripts/changelog.mjs) | Generates `CHANGELOG.md` from Conventional Commits history. |
| Git hooks | [.githooks/](.githooks/) | `commit-msg` (Conventional Commits) + `pre-push` (go vet, RBAC gate, conventions, npm lint). Install with `setup.ps1`/`setup.sh`. |
| PR conventions CI | [.github/workflows/pr-conventions.yml](.github/workflows/pr-conventions.yml) | Validates PR title and all commits on every PR to `main`. |
| PR template | [pull_request_template.md](pull_request_template.md) | Standard pull request template. |

## Conventions

- [conventions/AGENTS.md](conventions/AGENTS.md) — Agent blueprint: zero comments, descriptive variables, persistence rules (FHIR vs PostgreSQL), automatic commit/push, mandatory unit/E2E tests, hexagonal architecture.
- [conventions/FRONTEND_GUIDELINES.md](conventions/FRONTEND_GUIDELINES.md) — Front-end engineering standards: modular DDD scaffolding, TanStack Query, Zod + React Hook Form, premium accessible UI.
- [conventions/PROJECT_GUIDELINES.md](conventions/PROJECT_GUIDELINES.md) — Backend architecture: module structure, DI in `main.go`, security middleware, typed context keys, error handling.

## Usage

Skills are self-contained `SKILL.md` files. Copy a folder into your agent's skill directory:

- Codex: `~/.codex/skills/<name>/` or `.codex/skills/<name>/`
- opencode: `~/.agents/skills/<name>/` or `.opencode/skills/<name>/`
- Claude Code: `~/.claude/skills/<name>/` or `.claude/skills/<name>/`

Enable the git hooks once per clone:

```powershell
powershell -ExecutionPolicy Bypass -File .githooks/setup.ps1
```

```bash
chmod +x .githooks/* && ./.githooks/setup.sh
```

## License

[MIT](LICENSE)
