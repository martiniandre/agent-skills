#!/usr/bin/env bash
set -euo pipefail

if [[ -d "$(dirname "$0")/../plugins/healthcare-skills" ]]; then
    SOURCE_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
else
    SOURCE_ROOT="$(cd "$(dirname "$0")" && pwd)"
fi

TARGET="${1:-$(pwd)}"
SKILL_SCOPE="${SKILL_SCOPE:-project}"
NO_HOOKS="${NO_HOOKS:-0}"
NO_WORKFLOWS="${NO_WORKFLOWS:-0}"

echo "agent-skills installer"
echo "  source: $SOURCE_ROOT"
echo "  target: $TARGET"
echo "  skill scope: $SKILL_SCOPE"
echo ""

SKILLS_SOURCE="$SOURCE_ROOT/plugins/healthcare-skills/skills"
if [[ "$SKILL_SCOPE" == "global" ]]; then
    SKILLS_TARGET="$HOME/.agents/skills"
else
    SKILLS_TARGET="$TARGET/.agents/skills"
fi

echo "Installing skills to: $SKILLS_TARGET"
mkdir -p "$SKILLS_TARGET"
for skill_dir in "$SKILLS_SOURCE"/*; do
    skill_name="$(basename "$skill_dir")"
    mkdir -p "$SKILLS_TARGET/$skill_name"
    cp -f "$skill_dir/SKILL.md" "$SKILLS_TARGET/$skill_name/SKILL.md"
    echo "  skill: $skill_name"
done

echo "Installing scripts to: $TARGET/scripts"
mkdir -p "$TARGET/scripts"
cp -f "$SOURCE_ROOT/scripts/conventions-check.mjs" "$TARGET/scripts/"
cp -f "$SOURCE_ROOT/scripts/changelog.mjs" "$TARGET/scripts/"

if [[ "$NO_HOOKS" != "1" ]]; then
    echo "Installing git hooks to: $TARGET/.githooks"
    mkdir -p "$TARGET/.githooks"
    cp -f "$SOURCE_ROOT/.githooks/commit-msg" "$TARGET/.githooks/"
    cp -f "$SOURCE_ROOT/.githooks/pre-push" "$TARGET/.githooks/"
    cp -f "$SOURCE_ROOT/.githooks/setup.ps1" "$TARGET/.githooks/"
    cp -f "$SOURCE_ROOT/.githooks/setup.sh" "$TARGET/.githooks/"
    git config core.hooksPath .githooks
    echo "  hooks enabled via git config core.hooksPath"
fi

if [[ "$NO_WORKFLOWS" != "1" ]]; then
    echo "Installing GitHub workflows to: $TARGET/.github/workflows"
    mkdir -p "$TARGET/.github/workflows"
    cp -f "$SOURCE_ROOT/.github/workflows/ci-backend.yml" "$TARGET/.github/workflows/"
    cp -f "$SOURCE_ROOT/.github/workflows/ci-frontend.yml" "$TARGET/.github/workflows/"
    cp -f "$SOURCE_ROOT/.github/workflows/pr-conventions.yml" "$TARGET/.github/workflows/"
fi

echo ""
echo "Done. Install the plugin for IDE/Codex via the marketplace:"
echo "  codex plugin marketplace add martiniandre/agent-skills"
echo "  codex plugin install healthcare-skills"
