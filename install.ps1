param(
    [string]$Target = (Get-Location).Path,
    [switch]$NoHooks,
    [switch]$NoWorkflows,
    [string]$SkillScope = "project"
)

$ErrorActionPreference = "Stop"

$SourceRoot = if (Test-Path (Join-Path $PSScriptRoot "..\plugins\healthcare-skills")) {
    (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
} else {
    (Resolve-Path $PSScriptRoot).Path
}

Write-Host "agent-skills installer"
Write-Host "  source: $SourceRoot"
Write-Host "  target: $Target"
Write-Host "  skill scope: $SkillScope"
Write-Host ""

$skillsSource = Join-Path $SourceRoot "plugins\healthcare-skills\skills"
$skillNames = Get-ChildItem -Directory $skillsSource | Select-Object -ExpandProperty Name

$skillsTarget = if ($SkillScope -eq "global") {
    Join-Path $env:USERPROFILE ".agents\skills"
} else {
    Join-Path $Target ".agents\skills"
}

Write-Host "Installing $($skillNames.Count) skills to: $skillsTarget"
New-Item -ItemType Directory -Force -Path $skillsTarget | Out-Null
foreach ($skillName in $skillNames) {
    $destination = Join-Path $skillsTarget $skillName
    New-Item -ItemType Directory -Force -Path $destination | Out-Null
    Copy-Item -Force (Join-Path $skillsSource "$skillName\SKILL.md") (Join-Path $destination "SKILL.md")
    Write-Host "  skill: $skillName"
}

$scriptsSource = Join-Path $SourceRoot "scripts"
$scriptsTarget = Join-Path $Target "scripts"
Write-Host "Installing scripts to: $scriptsTarget"
New-Item -ItemType Directory -Force -Path $scriptsTarget | Out-Null
Copy-Item -Force (Join-Path $scriptsSource "conventions-check.mjs") $scriptsTarget
Copy-Item -Force (Join-Path $scriptsSource "changelog.mjs") $scriptsTarget

if (-not $NoHooks) {
    $hooksSource = Join-Path $SourceRoot ".githooks"
    $hooksTarget = Join-Path $Target ".githooks"
    Write-Host "Installing git hooks to: $hooksTarget"
    New-Item -ItemType Directory -Force -Path $hooksTarget | Out-Null
    Copy-Item -Force (Join-Path $hooksSource "commit-msg") $hooksTarget
    Copy-Item -Force (Join-Path $hooksSource "pre-push") $hooksTarget
    Copy-Item -Force (Join-Path $hooksSource "setup.ps1") $hooksTarget
    Copy-Item -Force (Join-Path $hooksSource "setup.sh") $hooksTarget
    git config core.hooksPath .githooks
    Write-Host "  hooks enabled via git config core.hooksPath"
}

if (-not $NoWorkflows) {
    $workflowsSource = Join-Path $SourceRoot ".github\workflows"
    $workflowsTarget = Join-Path $Target ".github\workflows"
    Write-Host "Installing GitHub workflows to: $workflowsTarget"
    New-Item -ItemType Directory -Force -Path $workflowsTarget | Out-Null
    Copy-Item -Force (Join-Path $workflowsSource "ci-backend.yml") $workflowsTarget
    Copy-Item -Force (Join-Path $workflowsSource "ci-frontend.yml") $workflowsTarget
    Copy-Item -Force (Join-Path $workflowsSource "pr-conventions.yml") $workflowsTarget
}

Write-Host ""
Write-Host "Done. Install the plugin for IDE/Codex via the marketplace:"
Write-Host "  codex plugin marketplace add martiniandre/agent-skills"
Write-Host "  codex plugin install healthcare-skills"
