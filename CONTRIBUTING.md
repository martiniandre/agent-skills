# Contributing

Thanks for contributing to agent-skills.

## Repository layout

- `plugins/healthcare-skills/skills/<name>/SKILL.md` — each skill is a self-contained `SKILL.md` file.
- `plugins/healthcare-skills/.codex-plugin/plugin.json` — plugin manifest consumed by Codex marketplaces.
- `.agents/plugins/marketplace.json` — marketplace catalog for `codex plugin marketplace add`.
- `scripts/` — reusable Node scripts (conventions check, changelog).
- `.githooks/` — Conventional Commits and pre-push validation hooks.
- `.github/workflows/` — reusable CI and validation workflows.
- `conventions/` — project convention documents.

## Skill conventions

Every `SKILL.md` must:

- Start with YAML frontmatter containing `name` and `description`.
- Match `name` to the folder name (lowercase-hyphen).
- Describe the trigger phrases and the exact steps, following the pattern of the existing skills.
- Contain no code comments and use descriptive multi-word variable names.

Validated in CI by `.github/workflows/skills-ci.yml`.

## Conventional Commits

Commit messages must follow Conventional Commits v1.0.0:

```
feat(skill): add migration-gen skill
fix(plugin): correct marketplace source path
docs: expand install instructions
```

Allowed types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.

## Local validation

```bash
# Validate all SKILL.md frontmatter (name/description/folder match)
bash -c 'find plugins -name SKILL.md | while read f; do dir=$(dirname "$f"); echo "$(basename "$dir") $(head -1 "$f")"; done'
```

```bash
# Conventions check on your changes
node scripts/conventions-check.mjs --files <changed-files>
```

## Release process

1. Update `plugins/healthcare-skills/.codex-plugin/plugin.json` version.
2. Regenerate the changelog: `node scripts/changelog.mjs`.
3. Commit and push to `main`.
4. Tag the release: `git tag vX.Y.Z && git push origin vX.Y.Z`.
