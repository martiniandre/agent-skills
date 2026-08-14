# agent-skills

Curated agent skills and reusable automation built for the Healthcare monorepo (Go + React/Vite). Distributed as a Codex plugin marketplace and compatible with opencode and Claude Code skill formats.

## Install (Codex plugin)

```bash
codex plugin marketplace add martiniandre/agent-skills
codex plugin install healthcare-skills
```

## Install (manual, any project)

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1
```

```bash
./install.sh
```

Installs all skills, scripts and git hooks into the target project. Flags: `-NoHooks`, `-NoWorkflows` (PowerShell), `NO_HOOKS=1`, `NO_WORKFLOWS=1`, `SKILL_SCOPE=global` (shell).

## Skills

All skills live under [plugins/healthcare-skills/skills](plugins/healthcare-skills/skills/):

| Skill | Description |
| --- | --- |
| [healthcare-autopilot](plugins/healthcare-skills/skills/healthcare-autopilot/) | Orchestrator/router that chains project skills into end-to-end pipelines (module generation, migration, commit, review). |
| [go-module-gen](plugins/healthcare-skills/skills/go-module-gen/) | Scaffolds a new Go gRPC backend domain module (Hexagonal Architecture, FHIR/PostgreSQL, RBAC, unit tests). |
| [frontend-module-gen](plugins/healthcare-skills/skills/frontend-module-gen/) | Scaffolds a new React (Vite + TypeScript) domain module (TanStack Query, Zod forms, Vitest + offline Playwright E2E). |
| [migration-gen](plugins/healthcare-skills/skills/migration-gen/) | Creates a numbered SQL migration pair (up/down) with reversible DDL. |
| [issue-to-feature](plugins/healthcare-skills/skills/issue-to-feature/) | Turns a GitHub issue into a complete shipped feature (branch, scaffold, RBAC, tests, PR). |
| [healthcare-commit](plugins/healthcare-skills/skills/healthcare-commit/) | Validates local integrity and publishes work with Conventional Commits v1.0.0 (commit + push). |

## Automation

| Piece | Location | What it does |
| --- | --- | --- |
| Plugin manifest | [plugins/healthcare-skills/.codex-plugin/plugin.json](plugins/healthcare-skills/.codex-plugin/plugin.json) | Codex plugin entry point bundling all skills. |
| Marketplace | [.agents/plugins/marketplace.json](.agents/plugins/marketplace.json) | Catalog consumed by `codex plugin marketplace add`. |
| opencode plugin | [opencode-plugin/skills-flows.ts](opencode-plugin/skills-flows.ts) | Exposes `list_skills`, `create_skill`, `validate_skills`, `list_flows`, `run_flow`. |
| Flows registry | [flows/registry.json](flows/registry.json) | Declarative automation flows (backend-module, frontend-module, full-feature, migration, changelog, issue-feature, finalize, review). |
| Conventions check | [scripts/conventions-check.mjs](scripts/conventions-check.mjs) | Gate for zero comments + descriptive variables (Go/TS); `--files` and `--strict` flags. |
| Changelog | [scripts/changelog.mjs](scripts/changelog.mjs) | Generates `CHANGELOG.md` from Conventional Commits history. |
| Git hooks | [.githooks/](.githooks/) | `commit-msg` (Conventional Commits) + `pre-push` (go vet, RBAC gate, conventions, npm lint). |
| PR conventions CI | [.github/workflows/pr-conventions.yml](.github/workflows/pr-conventions.yml) | Validates PR title and all commits on every PR to `main`. |
| CI templates | [.github/workflows/ci-backend.yml](.github/workflows/ci-backend.yml), [ci-frontend.yml](.github/workflows/ci-frontend.yml) | Reusable Go/npm pipelines (adjust the paths to your monorepo). |
| Skills self-CI | [.github/workflows/skills-ci.yml](.github/workflows/skills-ci.yml) | Validates every `SKILL.md` frontmatter on push/PR. |
| Docs deploy | [.github/workflows/docs-deploy.yml](.github/workflows/docs-deploy.yml) | Publishes this documentation to GitHub Pages. |
| PR template | [pull_request_template.md](pull_request_template.md) | Standard pull request template. |

## Conventions

- [conventions/AGENTS.md](conventions/AGENTS.md) — Agent blueprint: zero comments, descriptive variables, persistence rules (FHIR vs PostgreSQL), automatic commit/push, mandatory unit/E2E tests, hexagonal architecture.
- [conventions/FRONTEND_GUIDELINES.md](conventions/FRONTEND_GUIDELINES.md) — Front-end engineering standards: modular DDD scaffolding, TanStack Query, Zod + React Hook Form, premium accessible UI.
- [conventions/PROJECT_GUIDELINES.md](conventions/PROJECT_GUIDELINES.md) — Backend architecture: module structure, DI in `main.go`, security middleware, typed context keys, error handling.

## Skill directory (manual copies)

Skills are self-contained `SKILL.md` files. Copy a folder into your agent's skill directory:

- Codex: `~/.codex/skills/<name>/` or `.codex/skills/<name>/`
- opencode: `~/.agents/skills/<name>/` or `.opencode/skills/<name>/`
- Claude Code: `~/.claude/skills/<name>/` or `.claude/skills/<name>/`

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for conventions, local validation and the release process. Security issues: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
