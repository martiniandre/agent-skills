import { type Plugin, tool } from "@opencode-ai/plugin"
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { homedir } from "node:os"

interface SkillFrontmatter {
  name?: string
  description?: string
}

interface SkillEntry {
  name: string
  description: string
  scope: "project" | "global"
  file: string
}

interface FlowStep {
  cwd?: string
  command: string
  label?: string
  optional?: boolean
}

interface FlowPhase {
  name: string
  skill?: string
}

interface Flow {
  id: string
  name: string
  description: string
  triggers: string[]
  skill?: string
  skills?: string[]
  phases?: FlowPhase[]
  validate?: FlowStep[]
  commit?: boolean
  openPr?: boolean
}

interface FlowRegistry {
  flows: Flow[]
}

const SKILL_FILE = "SKILL.md"

function parseFrontmatter(content: string): SkillFrontmatter {
  const normalizedContent = content.replace(/^\uFEFF/, "")
  if (!normalizedContent.startsWith("---")) return {}
  const frontmatterEnd = normalizedContent.indexOf("\n---", 3)
  if (frontmatterEnd === -1) return {}
  const frontmatterBody = normalizedContent.slice(3, frontmatterEnd)
  const nameMatch = frontmatterBody.match(/^name:\s*(.+)$/m)
  const descriptionMatch = frontmatterBody.match(/^description:\s*(.+)$/m)
  return {
    name: nameMatch ? cleanFrontmatterValue(nameMatch[1]) : undefined,
    description: descriptionMatch ? cleanFrontmatterValue(descriptionMatch[1]) : undefined,
  }
}

function cleanFrontmatterValue(rawValue: string): string {
  return rawValue.trim().replace(/^["']|["']$/g, "")
}

async function collectSkillFiles(skillsRoot: string): Promise<string[]> {
  let entries
  try {
    entries = await readdir(skillsRoot, { withFileTypes: true })
  } catch {
    return []
  }
  const skillFiles: string[] = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const skillFile = path.join(skillsRoot, entry.name, SKILL_FILE)
    try {
      await stat(skillFile)
      skillFiles.push(skillFile)
    } catch {
      continue
    }
  }
  return skillFiles
}

async function loadSkills(projectRoot: string, homeRoot: string): Promise<SkillEntry[]> {
  const projectSkillsRoot = path.join(projectRoot, ".opencode", "skills")
  const agentSkillsRoot = path.join(homeRoot, ".agents", "skills")
  const configSkillsRoot = path.join(homeRoot, ".config", "opencode", "skills")
  const skillRoots: Array<[string, "project" | "global"]> = [
    [projectSkillsRoot, "project"],
    [agentSkillsRoot, "global"],
    [configSkillsRoot, "global"],
  ]
  const skills: SkillEntry[] = []
  for (const [root, scope] of skillRoots) {
    for (const skillFile of await collectSkillFiles(root)) {
      const content = await readFile(skillFile, "utf8")
      const frontmatter = parseFrontmatter(content)
      skills.push({
        name: frontmatter.name ?? path.basename(path.dirname(skillFile)),
        description: frontmatter.description ?? "(sem descrição)",
        scope,
        file: skillFile,
      })
    }
  }
  return skills
}

function validateSkillName(skillName: string): string | null {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(skillName)) {
    return "Nome inválido: use apenas letras minúsculas, números e hífens (ex: go-module-gen)."
  }
  if (skillName.length > 64) {
    return "Nome inválido: máximo de 64 caracteres."
  }
  return null
}

function normalizeText(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
}

const SKILL_TEMPLATES: Record<string, string> = {
  default: [
    "# {name}",
    "",
    "Descreva aqui o objetivo, o gatilho e os passos do fluxo.",
  ].join("\n"),
  "go-module": [
    "# {name}",
    "",
    "Creates a new backend Go gRPC module for the Healthcare monorepo following the AGENTS.MD blueprint.",
    "",
    "## Step 0 — Clarification (MANDATORY)",
    "",
    "Identify ambiguities about fields, business rules, persistence target (FHIR vs PostgreSQL) and expected behavior. Ask the user and wait. Never assume silently.",
    "",
    "## Step 1 — Persistence decision",
    "",
    "Clinical modules (Patient, Observation, Encounter, Condition, DiagnosticReport, ImagingStudy) live in the Google Cloud Healthcare API (FHIR) and need no SQL migration. Operational modules (auth, staff, telemetry, audit_logs, notifications, schedule) live in local PostgreSQL and need a numbered migration in backend/migrations/.",
    "",
    "## Step 2 — Scaffold",
    "",
    "1. Create backend/proto/{domain}.proto and compile stubs.",
    "2. Create backend/internal/modules/{domain}/ with model.go, repository.go, service.go, grpc_handler.go and register.go.",
    "3. Register every new endpoint in backend/internal/app/policy/policy.go (unregistered endpoints are blocked by default).",
    "4. Wire only `{domain}.Register(...)` in backend/cmd/api/main.go.",
    "",
    "## Step 3 — Tests",
    "",
    "Write unit tests in tests/service_test.go with a MockRepository in the same package, covering validations, defaults and repository failures.",
    "",
    "## Definition of Done",
    "",
    "- [ ] go build, go vet and go test green.",
    "- [ ] All RPCs registered in policy.go (RBAC gate green).",
    "- [ ] No comments and descriptive variable names.",
  ].join("\n"),
  "frontend-module": [
    "# {name}",
    "",
    "Creates a new React/Vite domain module for the Healthcare frontend following the FRONTEND_GUIDELINES.md.",
    "",
    "## Step 0 — Clarification (MANDATORY)",
    "",
    "Confirm the domain name, the API endpoints, the form fields and the routes before writing code.",
    "",
    "## Step 1 — Scaffold",
    "",
    "1. Create frontend/src/modules/{domain}/ with types.ts, api.ts, queries.ts, schemas.ts (Zod).",
    "2. Create the page, components and the module route; add the navigation entry.",
    "3. Add i18n entries using the module-bound translator pattern.",
    "",
    "## Step 2 — Tests",
    "",
    "Write Vitest unit tests for reusable components, custom hooks and integration helpers. Write Playwright E2E tests in frontend/e2e/ with all external calls and auth intercepted offline via page.route() (see helpers.ts). Test titles strictly in English.",
    "",
    "## Definition of Done",
    "",
    "- [ ] npm run lint, npm run test, npm run build and npm run test:e2e green.",
    "- [ ] E2E suite runs 100% offline without a backend.",
    "- [ ] No comments and descriptive variable names.",
  ].join("\n"),
  commit: [
    "# {name}",
    "",
    "Publishes finished work following the Healthcare conventions.",
    "",
    "## Step 1 — Inspect changes",
    "",
    "git status, git diff --stat, git log --oneline -5. Confirm no secrets (.env) are staged.",
    "",
    "## Step 2 — Validate local integrity",
    "",
    "Run the checks for the changed areas: backend (go build, go test, go vet), frontend (npm run lint, npm run test, npm run build), e2e (npm run test:e2e). Fix failures before committing.",
    "",
    "## Step 3 — Stage and commit",
    "",
    "git add . then commit with Conventional Commits v1.0.0: <type>(<scope>): <subject> with types feat, fix, docs, style, refactor, test, chore.",
    "",
    "## Step 4 — Push",
    "",
    "git push to the active branch. If rejected (remote moved), git pull --rebase and retry.",
  ].join("\n"),
  review: [
    "# {name}",
    "",
    "Reviews the current branch work against the AGENTS.MD conventions.",
    "",
    "## Step 1 — Validation",
    "",
    "Run fast checks: go vet (backend) and npm run lint (frontend). Optionally run the conventions gate: node scripts/conventions-check.mjs.",
    "",
    "## Step 2 — Review axes",
    "",
    "Check Hexagonal Architecture (model/service/repository/handler/register), RBAC registration in policy.go (every proto RPC registered), mandatory unit tests (backend MockRepository, frontend Vitest), E2E offline coverage for changed flows, zero comments and descriptive variable names.",
    "",
    "## Step 3 — PR",
    "",
    "Open the PR with gh pr create --base main, filling the official template from .github/pull_request_template.md.",
  ].join("\n"),
  migration: [
    "# {name}",
    "",
    "Creates a numbered SQL migration pair for the Healthcare backend.",
    "",
    "## Step 1 — Sequence",
    "",
    "List backend/migrations/ and compute NNN = highest existing number + 1.",
    "",
    "## Step 2 — Files",
    "",
    "Create {NNN}_{snake_case_name}.up.sql and {NNN}_{snake_case_name}.down.sql with reversible PostgreSQL DDL. Same base name for both.",
    "",
    "## Step 3 — Validate",
    "",
    "Confirm the number is unique and both files exist. No comments in the generated SQL.",
  ].join("\n"),
  "issue-feature": [
    "# {name}",
    "",
    "Turns a GitHub issue into a complete feature.",
    "",
    "## Step 1 — Read the issue",
    "",
    "gh issue view <N> --json number,title,body,labels --jq '{number,title,body}'. Extract domain, fields, rules and acceptance criteria. Ask if ambiguous.",
    "",
    "## Step 2 — Branch and implement",
    "",
    "Create a feature branch (feature/<kebab-slug>). Run the go-module-gen and/or frontend-module-gen skills. Register endpoints in policy.go.",
    "",
    "## Step 3 — Validate and PR",
    "",
    "Run the full validation matrix (backend build/vet/test, frontend lint/test/build/e2e). Commit, push, and open a PR with 'Closes #<N>'.",
  ].join("\n"),
}

export const SkillsFlowsPlugin: Plugin = async ({ worktree, directory, client, $ }) => {
  const projectRoot = worktree ?? directory
  const flowsFile = path.join(projectRoot, ".opencode", "flows", "registry.json")

  client.app.log({
    body: {
      service: "skills-flows",
      level: "info",
      message: "Skills & Flows plugin loaded",
      extra: { project: projectRoot },
    },
  }).catch(() => {})

  const loadRegistry = async (): Promise<FlowRegistry | null> => {
    try {
      const rawRegistry = await readFile(flowsFile, "utf8")
      return JSON.parse(rawRegistry) as FlowRegistry
    } catch {
      return null
    }
  }

  return {
    tool: {
      list_skills: tool({
        description: "List all available agent skills (project .opencode/skills and global ~/.agents/skills) with name, description and scope. Use to discover the automation available for this repo.",
        args: {
          scope: tool.schema.enum(["all", "project", "global"]).default("all"),
        },
        async execute(args, context) {
          const skills = await loadSkills(context.worktree ?? context.directory, homedir())
          const filteredSkills = args.scope === "all" ? skills : skills.filter((skill) => skill.scope === args.scope)
          if (filteredSkills.length === 0) return "Nenhuma skill encontrada."
          return filteredSkills
            .map((skill) => `- ${skill.name} [${skill.scope}] ${skill.description}`)
            .join("\n")
        },
      }),

      create_skill: tool({
        description: "Create a new agent skill (SKILL.md) with valid frontmatter. Scope 'project' writes to <repo>/.opencode/skills; scope 'global' writes to ~/.agents/skills. Optionally pick a ready-made template (go-module, frontend-module, commit, review, migration, issue-feature). Refuses to overwrite existing skills.",
        args: {
          name: tool.schema.string().describe("Skill name in lowercase-hyphen format; must match the folder name"),
          description: tool.schema.string().describe("One sentence describing what the skill does and when to trigger it"),
          body: tool.schema.string().optional().describe("Optional skill body markdown. A template (or a minimal scaffold when template is 'default') is used when omitted."),
          template: tool.schema.enum(["default", "go-module", "frontend-module", "commit", "review", "migration", "issue-feature"]).default("default").describe("Ready-made body template"),
          scope: tool.schema.enum(["project", "global"]).default("project"),
        },
        async execute(args, context) {
          const nameValidationError = validateSkillName(args.name)
          if (nameValidationError) return nameValidationError
          const skillsRoot =
            args.scope === "global"
              ? path.join(homedir(), ".agents", "skills")
              : path.join(context.worktree ?? context.directory, ".opencode", "skills")
          const skillFile = path.join(skillsRoot, args.name, SKILL_FILE)
          try {
            await stat(skillFile)
            return `A skill "${args.name}" já existe em ${skillFile}. Escolha outro nome ou remova a existente antes.`
          } catch {
            // skill does not exist yet, proceed with creation
          }
          await mkdir(path.dirname(skillFile), { recursive: true })
          const selectedTemplate = SKILL_TEMPLATES[args.template] ?? SKILL_TEMPLATES.default
          const skillBody = args.body ?? selectedTemplate.replaceAll("{name}", args.name)
          const skillContent = [
            "---",
            `name: ${args.name}`,
            `description: ${args.description}`,
            "---",
            "",
            skillBody,
            "",
          ].join("\n")
          await writeFile(skillFile, skillContent, "utf8")
          return `Skill "${args.name}" criada em ${skillFile} com o template '${args.template}'. Reinicie o opencode para carregá-la.`
        },
      }),

      validate_skills: tool({
        description: "Validate all SKILL.md files (project and global): presence of frontmatter, required name and description fields, and name matching the folder name. Returns a per-skill report.",
        args: {},
        async execute(_args, context) {
          const skills = await loadSkills(context.worktree ?? context.directory, homedir())
          const issues: string[] = []
          for (const skill of skills) {
            const content = await readFile(skill.file, "utf8")
            const frontmatter = parseFrontmatter(content)
            const folderName = path.basename(path.dirname(skill.file))
            if (!content.startsWith("---")) issues.push(`- ${skill.file}: sem frontmatter (---)`)
            if (!frontmatter.name) issues.push(`- ${skill.file}: campo 'name' ausente`)
            if (!frontmatter.description) issues.push(`- ${skill.file}: campo 'description' ausente`)
            if (frontmatter.name && frontmatter.name !== folderName) {
              issues.push(`- ${skill.file}: name '${frontmatter.name}' não coincide com a pasta '${folderName}'`)
            }
          }
          if (issues.length === 0) return `Todas as ${skills.length} skills analisadas são válidas.`
          return [`${skills.length} skills analisadas, ${issues.length} problema(s):`, ...issues].join("\n")
        },
      }),

      list_flows: tool({
        description: "List the automation flows registered in <repo>/.opencode/flows/registry.json, with triggers, ordered phases (linked skills), validation steps (label/optional) and commit/PR flags.",
        args: {},
        async execute(_args, context) {
          const registry = await loadRegistry()
          if (!registry || registry.flows.length === 0) {
            return "Nenhum flow registrado neste projeto. Crie <repo>/.opencode/flows/registry.json com { \"flows\": [...] }."
          }
          return registry.flows
            .map(
              (flow) => {
                const orderedSkills =
                  flow.phases?.map((phase) => phase.skill).filter((skillName): skillName is string => Boolean(skillName)) ??
                  flow.skills ??
                  (flow.skill ? [flow.skill] : [])
                const phasesLine = flow.phases?.length
                  ? flow.phases.map((phase) => `${phase.name}${phase.skill ? ` (${phase.skill})` : ""}`).join(" -> ")
                  : (orderedSkills.length ? `Passos: ${orderedSkills.join(" -> ")}` : "Passos: nenhum")
                return (
                  `- ${flow.id} — ${flow.name} (commit: ${flow.commit ?? false}, PR: ${flow.openPr ?? false})\n` +
                  `  ${flow.description}\n` +
                  `  ${phasesLine}\n` +
                  `  Triggers: ${flow.triggers.join(", ")}\n` +
                  (flow.validate?.length
                    ? `  Validação: ${flow.validate.map((step) => `${step.label ?? step.command}${step.optional ? " (opcional)" : ""}`).join("; ")}`
                    : `  Validação: nenhuma`)
                )
              }
            )
            .join("\n")
        },
      }),

      run_flow: tool({
        description: "Run an automation flow by id (or match a trigger phrase) from <repo>/.opencode/flows/registry.json. Executes its validation commands via shell in each step cwd and returns a report (optional steps warn without blocking) plus ordered next actions (load each phase skill, commit and open PR when flagged).",
        args: {
          flow: tool.schema.string().optional().describe("Flow id as registered in the registry"),
          trigger: tool.schema.string().optional().describe("Trigger phrase matched against the flow triggers"),
        },
        async execute(args, context) {
          const registry = await loadRegistry()
          if (!registry || registry.flows.length === 0) {
            return "Nenhum flow registrado neste projeto. Crie <repo>/.opencode/flows/registry.json com { \"flows\": [...] }."
          }
          const matchedFlow = args.flow
            ? registry.flows.find((flow) => flow.id === args.flow)
            : args.trigger
              ? registry.flows.find((flow) =>
                  flow.triggers.some((trigger) => trigger.toLowerCase().includes((args.trigger ?? "").toLowerCase()))
                )
              : undefined
          if (!matchedFlow) {
            return `Flow não encontrado. Registrados: ${registry.flows.map((flow) => flow.id).join(", ")}`
          }

          const baseDirectory = context.worktree ?? context.directory
          const stepResults: string[] = []
          let blockedSteps = 0
          let warningSteps = 0
          for (const step of matchedFlow.validate ?? []) {
            const stepDirectory = step.cwd ? path.join(baseDirectory, step.cwd) : baseDirectory
            const commandTokens = step.command.split(/\s+/)
            const result = await $`${commandTokens}`.cwd(stepDirectory).nothrow().quiet()
            const stepOutput = result.stdout.toString().trim().slice(0, 2000)
            const stepPassed = result.exitCode === 0
            const stepLabel = step.label ?? step.command
            if (!stepPassed) {
              if (step.optional) warningSteps += 1
              else blockedSteps += 1
            }
            const statusMark = stepPassed ? "PASS" : step.optional ? "WARN" : "FAIL"
            const outputSnippet = stepOutput
              ? `\n  ${stepOutput.split("\n").slice(0, 10).join("\n  ")}`
              : ""
            stepResults.push(
              `- ${statusMark} (exit ${result.exitCode}) ${stepLabel}${step.optional ? " [opcional]" : ""}${outputSnippet}`
            )
          }

          const orderedSkills: string[] =
            matchedFlow.phases
              ?.map((phase) => phase.skill)
              .filter((skillName): skillName is string => Boolean(skillName)) ??
            matchedFlow.skills ??
            (matchedFlow.skill ? [matchedFlow.skill] : [])

          const nextActions: string[] = []
          if (matchedFlow.phases?.length) {
            matchedFlow.phases.forEach((phase, phaseIndex) => {
              const action = `${phaseIndex + 1}. ${phase.name}`
              nextActions.push(phase.skill ? `${action} — carregue a skill '${phase.skill}' (tool skill) e execute.` : action)
            })
          } else if (orderedSkills.length) {
            nextActions.push(`Carregue as skills em ordem e execute: ${orderedSkills.join(" -> ")}`)
          }
          if (blockedSteps === 0 && matchedFlow.commit) {
            nextActions.push("Após as fases, publique: carregue a skill 'healthcare-commit' e execute (valida, commita e faz push).")
          }
          if (blockedSteps === 0 && matchedFlow.openPr) {
            nextActions.push("Abra o PR para main com 'gh pr create', preenchendo o template oficial de .github/pull_request_template.md.")
          }
          if (blockedSteps > 0) {
            nextActions.push(`Corrija os ${blockedSteps} passo(s) de validação com falha antes de continuar.`)
          }
          if (warningSteps > 0) {
            nextActions.push(`Atenção: ${warningSteps} passo(s) opcional(is) falharam — não bloqueiam, mas revise os motivos.`)
          }

          return [
            `Flow: ${matchedFlow.id} (${matchedFlow.name})`,
            "",
            ...(matchedFlow.validate?.length ? stepResults : ["- (sem passos de validação definidos)"]),
            "",
            "Próximos passos:",
            ...nextActions,
          ].join("\n")
        },
      }),
    },

    "chat.message": async (input, output) => {
      const registry = await loadRegistry()
      if (!registry || registry.flows.length === 0) return
      const userMessageText = output.parts
        .filter((part) => part.type === "text")
        .map((part) => part.text)
        .join("\n")
      if (!userMessageText.trim()) return
      const normalizedMessage = normalizeText(userMessageText)
      const matchedFlows = registry.flows.filter((flow) =>
        flow.triggers.some((trigger) => {
          const normalizedTrigger = normalizeText(trigger)
          return Boolean(normalizedTrigger) && normalizedMessage.includes(normalizedTrigger)
        })
      )
      if (matchedFlows.length === 0) return
      const suggestionText = [
        "FLOW DETECTADO (plugin skills-flows) — pipeline automatizada disponível:",
        ...matchedFlows.map(
          (flow) =>
            `- ${flow.name}: use a ferramenta run_flow com flow "${flow.id}" para executar a automação (${flow.validate?.length ?? 0} validações, commit: ${flow.commit ?? false}, PR: ${flow.openPr ?? false}).`
        ),
      ].join("\n")
      output.parts.push({
        id: crypto.randomUUID(),
        sessionID: input.sessionID,
        messageID: input.messageID ?? output.message.id,
        type: "text",
        synthetic: true,
        text: suggestionText,
      })
    },
  }
}
