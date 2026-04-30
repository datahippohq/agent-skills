---
name: datahippo-diagnosing-services
description: >-
  Cross-signal root cause analysis when a service is degraded or failing.
  Use this skill when the user says "why is X slow", "diagnose errors in",
  "what's wrong with my service", "service is down", "high latency on",
  "5xx errors spiking", "debug this outage", or anything about service
  degradation, even if they don't say "diagnose" or "root cause". Any
  complaint about a backend service behaving badly triggers this skill.
---

# Diagnosing Services

Systematic cross-signal investigation for service degradation, errors, or performance anomalies using the DataHippo MCP server.

## Prerequisites

- The DataHippo MCP server (`datahippo`) is connected and authenticated.
- The user's project has at least one service sending traces, logs, or exceptions.
- You know (or can discover) the service name the user is asking about.

## When to use

- User reports a service is slow, erroring, or down.
- User asks "why is X broken?", "what's wrong with my API?", or similar.
- User mentions elevated latency, error rates, or timeouts on an endpoint.
- User pastes an error or stack trace and asks what's going on.
- User says "something changed after the last deploy" — even if they don't say "diagnose".

## Do NOT use when

- The user is asking about LLM gateway costs, token usage, or model performance — use `datahippo-analyzing-llm` instead.
- The user wants to create or manage prompts — use `datahippo-managing-prompts` instead.
- The user is building a dashboard or alert rule — other skills cover those.
- The user just wants to list services with no diagnostic intent (a plain `datahippo:list` call suffices).

## Workflow

1. **Identify the service.**
   Call `datahippo:list` with `resource: "services"` to get all known services. Match the user's description to a service name. If ambiguous, ask.

2. **Get endpoint baseline.**
   Call `datahippo:analyze` with `analysis: "endpoint_summary"` and `service` set to the identified service name. This returns per-endpoint request counts, error rates, and latency percentiles — the single most useful starting point.

3. **Detect faulty deployments.**
   Call `datahippo:analyze` with `analysis: "detect_faults"` and `service` set to the service name. This runs anomaly detection across recent deployments and flags versions with degraded metrics. If a faulty version is found, note it — it's likely the root cause.

4. **Compare recent versions.**
   Call `datahippo:list` with `resource: "service_versions"` and `service` to get the last several deployments. Pick the current version and the previous stable one. Then call `datahippo:analyze` with `analysis: "compare_versions"`, passing `service`, `baseline` (previous version), and `comparison` (current version). Look for regressions in latency, error rate, or throughput.

5. **Examine exceptions.**
   Call `datahippo:list` with `resource: "exceptions"` and optionally `status: "unresolved"` to find active exception groups. For the most relevant exception, call `datahippo:analyze` with `analysis: "root_cause"` and `exception_id` set to that exception's ID. This returns an AI-generated root cause hypothesis with supporting evidence.

6. **Search correlated logs.**
   Call `datahippo:search` with `source: "logs"`, `service` set to the service name, and `level: "error"` (or `severity: "error,warn"`). Use `time_range` to scope to the incident window. If you have a trace ID from a failing request, pass `trace_id` to get correlated logs for that specific transaction.

7. **Inspect slow traces.**
   Call `datahippo:list` with `resource: "traces"`, `service`, `sort_by: "duration"`, `sort_order: "desc"`, and a time window via `start_time`/`end_time`. This surfaces the slowest requests. For a specific trace, call `datahippo:get` with `resource: "trace"` and the `trace_id` to see the full span waterfall.

8. **Compare profiles (if available).**
   Call `datahippo:list` with `resource: "service_profiles"` and `service` to check if CPU/heap profiles exist. If two versions have profiles, call `datahippo:analyze` with `analysis: "compare_profiles"`, passing `service`, `version1`, and `version2`. This highlights functions with the largest performance delta.

9. **Synthesize and report.**
   Rank findings by likelihood of being the root cause. Structure the report as:
   - **Summary**: one-sentence verdict (e.g. "Version v2.4.1 introduced a regression in /api/orders causing 3x latency").
   - **Evidence**: bullet list of signals that support the conclusion (fault detection result, version comparison delta, top exception, slow trace IDs).
   - **Remediation**: concrete next steps (rollback to version X, fix the N+1 query in handler Y, scale pod Z).

## Guardrails

- **Always start with `endpoint_summary`.** It provides the baseline context that every subsequent step depends on. Never skip it.
- **Time-bound every query.** Use `start_time`/`end_time` or `time_range` so results are scoped to the incident window, not all of history.
- **Present evidence, not speculation.** Every claim must reference a specific trace ID, exception ID, version string, or metric value returned by a tool call.
- **Suggest specific remediation.** "Investigate further" is not helpful. Recommend a rollback version, a code path to fix, or a resource to scale.
- **Don't skip steps on assumption.** Even if the user says "it's the last deploy", still run fault detection and version comparison to confirm with data.
- **Respect tool schemas.** Always read the `datahippo` MCP server tool descriptors for current parameter names and types — never hardcode schemas from memory.
