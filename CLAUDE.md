# DataHippo Agent Skills

This repository contains agent skills for the DataHippo observability and LLM
gateway platform. Skills are consumed by Claude Code, Codex, and Cursor via the
plugin system.

## MCP Server

All skills interact with the DataHippo MCP server which exposes six tools:

- `datahippo:search` — Cross-source search (logs, llm_requests, web)
- `datahippo:list` — Browse and paginate resources (traces, services, dashboards, alerts, metrics, prompts, …)
- `datahippo:get` — Fetch a specific resource by ID (trace, session, alert_rule, dashboard, …)
- `datahippo:analyze` — Analytics, custom queries, diagnostics (widget_query, otel_metrics, root_cause, LLM metrics, …)
- `datahippo:execute` — Create, update, configure, deploy (dashboards, alerts, prompts, integrations, …)
- `datahippo:delete` — Remove resources (alert_rule, widget, health_check, …)

Documentation is available as MCP resources under `agent://` URIs. Read them
with `FetchMcpResource` — never hardcode schema into skills.

## Conventions

- Skill naming: `datahippo-<gerund>-<noun>`, lowercase with hyphens.
- SKILL.md: YAML frontmatter (`name`, `description`), body under 500 lines.
- MCP tool references: always fully qualified `datahippo:<tool_name>`.
- Schema source of truth: MCP server descriptors. Read `agent://*` resources at
  runtime.
- Long reference material goes in `references/` subdirectories.

## Testing

Run a skill by asking the agent a question that matches the skill's trigger
phrases. Verify that it calls the correct MCP tools with valid parameters.
