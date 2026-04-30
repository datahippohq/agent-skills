---
name: datahippo-managing-prompts
description: >-
  Manage prompt lifecycle: create configs, version prompts, deploy with
  traffic splits, A/B test, check rollout metrics, promote, pause, and
  rollback. Use this skill when the user says "create a prompt", "deploy
  prompt version", "roll out", "A/B test prompts", "check rollout
  metrics", "promote version", "pause rollout", "rollback prompt",
  "split traffic between versions", or anything about prompt management,
  even if they don't say "prompt" explicitly. Any request to version,
  deploy, or compare prompt variants triggers this skill.
---

# Managing Prompts

Full prompt lifecycle management — create configurations, author versions, deploy with traffic splits, monitor rollout metrics, promote winners, and rollback failures — using the DataHippo MCP server.

## Prerequisites

- The DataHippo MCP server (`datahippo`) is connected and authenticated.
- The user's project has the LLM gateway enabled (prompts are served through the gateway).
- At least one LLM provider integration is configured. Verify with `datahippo:list` with `resource: "integrations"` if unsure.

## When to use

- User wants to create a new prompt configuration or version.
- User asks to deploy a prompt version with a traffic split (A/B test, canary).
- User wants to check how a rollout is performing (latency, cost, scores).
- User asks to promote a winning version to 100% traffic.
- User asks to pause an active rollout or rollback to a previous version.
- User says "split traffic", "canary deploy", or "A/B test" for prompts — even if they don't say "prompt" explicitly.

## Do NOT use when

- The user is asking about LLM costs or model metrics without prompt management intent — use `datahippo-analyzing-llm` instead.
- The user is diagnosing a backend service issue — use `datahippo-diagnosing-services` instead.
- The user just wants to run a one-off prompt in the playground — a direct `datahippo:analyze` call with `analysis: "playground"` suffices without this skill.

## Workflow

### Orientation: list existing state

Before any mutating action, always check what already exists to avoid duplicates and to understand the current state.

- **List prompt configs:** Call `datahippo:list` with `resource: "prompt_configs"` to see all configs.
- **List versions for a config:** Call `datahippo:list` with `resource: "prompt_versions"` and `config_id`.
- **List active rollouts:** Call `datahippo:list` with `resource: "rollouts"` (optionally with `config_id` to scope).

### Action: Create

1. **Create a prompt configuration.**
   Call `datahippo:execute` with `resource: "prompt"`, `action: "create_config"`, and `params` containing the config name and metadata. This is the top-level container that groups versions together.

2. **Create a prompt version.**
   Call `datahippo:execute` with `resource: "prompt"`, `action: "create_version"`, and `params` containing `config_id`, the prompt template, model settings, and a version label. Each version is immutable once created.

### Action: Deploy (A/B test / canary)

3. **Deploy a version with traffic split.**
   Call `datahippo:execute` with `resource: "prompt"`, `action: "deploy"`, and `params` specifying the version(s) and their traffic percentages. This creates a rollout object that the gateway uses to route requests.

   Example: deploy version A at 90% and version B at 10% for a canary.

### Action: Monitor

4. **Check rollout metrics.**
   Call `datahippo:get` with `resource: "rollout_metrics"` and `rollout_id`. This returns per-version performance data: request count, latency percentiles, error rate, cost, and any attached LLM scores. Compare the variants to determine a winner.

   For a broader view, also call `datahippo:get` with `resource: "rollout"` and `rollout_id` to see the rollout configuration, status, and traffic split.

### Action: Promote

5. **Promote the winning version.**
   After confirming the winning variant via metrics, call `datahippo:execute` with `resource: "prompt"`, `action: "promote"`, and `params` identifying the rollout and the version to promote. This shifts 100% of traffic to the winner.

### Action: Complete

6. **Complete the rollout.**
   Call `datahippo:execute` with `resource: "prompt"`, `action: "complete"`, and `params` with the `rollout_id`. This finalizes the rollout and locks in the promoted version as the new default.

### Action: Pause

7. **Pause a rollout.**
   If something looks wrong, call `datahippo:execute` with `resource: "prompt"`, `action: "pause"`, and `params` with the `rollout_id`. This freezes traffic distribution at its current state without reverting.

### Action: Rollback

8. **Rollback to a previous version.**
   Call `datahippo:execute` with `resource: "prompt"`, `action: "rollback"`, and `params` with the `rollout_id`. This reverts traffic to the version that was active before the rollout started.

## Guardrails

- **Always list before creating.** Before creating a new prompt config, call `datahippo:list` with `resource: "prompt_configs"` to check if one with the same name already exists. Creating duplicates causes routing confusion.
- **Always check metrics before promoting.** Never promote a version without first calling `datahippo:get` with `resource: "rollout_metrics"`. The user needs to see the data. Present a clear comparison table of the variants.
- **Confirm destructive actions.** Before executing `rollback` or `pause`, summarize what will happen and ask the user to confirm. These actions affect live traffic.
- **Never auto-promote without metrics.** Even if the user says "just promote it", first fetch and display rollout metrics. If there's insufficient data (e.g., <100 requests per variant), warn the user that the comparison may not be statistically meaningful.
- **Immutable versions.** Prompt versions cannot be edited after creation. If the user wants to change a prompt, create a new version rather than trying to update an existing one.
- **Respect tool schemas.** Always read the `datahippo` MCP server tool descriptors for current parameter names and types — never hardcode schemas from memory.
