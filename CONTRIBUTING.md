# Contributing to DataHippo Agent Skills

## Getting Started

1. Fork and clone the repository.
2. Create a feature branch from `main`.
3. Follow the conventions below.
4. Open a pull request.

## Adding a New Skill

1. Create a directory under `plugins/datahippo/skills/<skill-name>/`.
2. Add a `SKILL.md` following the structure below.
3. Update `README.md` with the new skill in the Available Skills table.

## Conventions

- **Skill naming**: `datahippo-<gerund>-<noun>`, lowercase with hyphens.
  `name` in frontmatter must match the directory name.
- **Descriptions**: Imperative, pushy, third-person. State what the skill does
  and when to trigger it, with explicit user-phrase examples and an
  "even if they don't say X" clause. Under 1024 characters.
- **"Do NOT use" lists**: Only mention genuinely competing sibling skills.
- **MCP tool references**: Always fully qualified `datahippo:<tool_name>` form.
- **Schema reference**: The MCP server is the source of truth. Read `agent://*`
  resources at runtime — never transcribe full schemas into skills.
- **Reference files**: Move material over 300 lines into `references/` or
  `scripts/` subdirectories. Files over 100 lines need a `## Contents` TOC.
- **SKILL.md length**: Under 500 lines. Use progressive disclosure.
- **Plugin manifests**: Keep `.codex-plugin`, `.cursor-plugin`, `.claude-plugin`
  in sync.

## Plugin Versioning (CalVer)

- Format: `YYYY.MM.DD` with optional `.N` micro suffix for same-day releases.
- Version lives in three plugin manifests per plugin.
- Auto-bumped by GitHub Actions on merge to `main`.

## SKILL.md Structure

```markdown
---
name: datahippo-example-skill
description: >
  One-paragraph description with trigger phrases.
---

# Skill Title

## Prerequisites
## When to use
## Do NOT use when
## Workflow
### Step 1: ...
### Step 2: ...
## Guardrails
## Examples
```

## PR Checklist

- [ ] `name` in frontmatter matches directory name
- [ ] README.md updated with new skill
- [ ] Plugin versions bumped (auto-bumped on merge)
- [ ] Tested locally
