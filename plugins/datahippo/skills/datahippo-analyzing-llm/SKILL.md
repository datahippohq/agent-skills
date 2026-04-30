---
name: datahippo-analyzing-llm
description: >-
  Analyze LLM gateway costs, performance, model metrics, and sessions.
  Use this skill when the user says "show LLM costs", "which model is
  cheapest", "compare models", "analyze session", "LLM usage", "token
  consumption", "model performance", "how much am I spending on AI",
  "show me request latency by model", or asks anything about LLM
  gateway data, even if they don't say "analyze" or "LLM". Any question
  about AI model spend, throughput, or session replay triggers this.
---

# Analyzing LLM Gateway

Investigate LLM gateway costs, performance, model comparisons, and session-level conversation replay using the DataHippo MCP server.

## Prerequisites

- The DataHippo MCP server (`datahippo`) is connected and authenticated.
- The user's project routes LLM traffic through the DataHippo gateway (or has LLM telemetry ingested).
- At least one LLM provider integration is configured (check via `datahippo:list` with `resource: "integrations"` if unsure).

## When to use

- User asks about LLM costs, spend, or billing breakdown.
- User wants to know which model is cheapest, fastest, or most accurate.
- User says "compare GPT-4o vs Claude" or any model comparison request.
- User asks about token consumption, request volume, or error rates by model.
- User wants to inspect a specific LLM session or conversation.
- User asks "who is using the most tokens?" or anything about per-user LLM metrics.
- User mentions "LLM usage" or "AI spend" — even if they don't say "analyze".

## Do NOT use when

- The user is diagnosing a backend service (latency, errors, traces) — use `datahippo-diagnosing-services` instead.
- The user wants to create, deploy, or manage prompt versions — use `datahippo-managing-prompts` instead.
- The user is searching for a specific LLM request by content and doesn't need aggregated analysis — a direct `datahippo:search` with `source: "llm_requests"` may suffice.

## Workflow

1. **Determine the analysis type.**
   Classify the user's question into one of: overview, model breakdown, cost analysis, user metrics, model comparison, session drill-down, or request search. If unclear, start with overview (step 2) and refine.

2. **Overview — high-level gateway health.**
   Call `datahippo:analyze` with `analysis: "llm_overview"`. This returns aggregate request counts, total cost, average latency, error rate, and token usage across all models. Present this first to orient the conversation.

3. **Model breakdown — per-model metrics.**
   Call `datahippo:analyze` with `analysis: "llm_model_metrics"`. This gives a per-model table of request count, latency percentiles, error rate, token usage, and cost. Use this to answer "which model is fastest?" or "where is cost concentrated?".

4. **Cost analysis — daily spend trend.**
   Call `datahippo:analyze` with `analysis: "llm_cost_daily"`. This returns a day-by-day cost series. Use it to identify spend spikes, trends, or anomalies. Combine with model metrics to attribute cost to specific models.

5. **User metrics — per-user consumption.**
   Call `datahippo:analyze` with `analysis: "llm_user_metrics"`. This breaks down requests, tokens, and cost by user ID. Use it to answer "who's using the most?" or to detect abuse patterns.

6. **Model comparison — side-by-side evaluation.**
   Call `datahippo:analyze` with `analysis: "compare_models"`, providing `compare_models` (list of model identifiers like `["gpt-4o", "claude-sonnet-4-6"]`) and `messages` (the test conversation). Both models receive the same prompt and their responses are returned side-by-side with latency and token counts.

   To check pricing before comparing, call `datahippo:list` with `resource: "llm_pricing"` to see input/output token costs per model.

7. **Session drill-down — conversation replay.**
   - List sessions: call `datahippo:list` with `resource: "sessions"`. Use `name_pattern` for substring search or `profile_id` to filter by session profile.
   - Get session metadata: call `datahippo:get` with `resource: "session"` and `session_id`.
   - Get full conversation: call `datahippo:get` with `resource: "session_requests"` and `session_id`. This returns every request/response pair in the session with model, tokens, latency, and cost per turn.
   - Get scores for a request: call `datahippo:get` with `resource: "request_scores"` and `request_id` for any evaluated request.

8. **Request search — find specific prompts or completions.**
   Call `datahippo:search` with `source: "llm_requests"` and a `query` string. Optionally filter by `model`, `user_id`, `session_id`, or `start_time`/`end_time`. This does full-text search across prompt and completion content.

## Guardrails

- **Start with overview before drilling down.** Always call `llm_overview` first (unless the user's question is already very specific) to establish context. Jumping straight to a detail view without context leads to misinterpretation.
- **Present costs in human-readable format.** Convert raw token counts and fractional dollar amounts into clear summaries: "$42.17 over the last 7 days", "GPT-4o accounts for 68% of total spend".
- **Compare models on the same prompt.** When using `compare_models`, always send identical messages to each model. Never compare outputs generated from different prompts.
- **Time-scope everything.** When the user says "this week" or "today", translate to explicit `start_time`/`end_time` ISO 8601 timestamps in your queries.
- **Don't guess pricing.** Use `datahippo:list` with `resource: "llm_pricing"` to get actual per-token costs rather than relying on memorized pricing that may be outdated.
- **Respect tool schemas.** Always read the `datahippo` MCP server tool descriptors for current parameter names and types — never hardcode schemas from memory.
