---
name: datahippo-investigating-alerts
description: >-
  Investigate and diagnose why a DataHippo alert fired. Use when the user asks
  why an alert fired, wants to investigate or triage an alert, asks what caused
  a specific alert, wants an alert explained, or mentions a firing alert. Also
  use when the user pastes an alert notification or links to an alert — even if
  they don't say "investigate" — because they almost certainly want root-cause
  analysis. Trigger phrases: "why did this alert fire", "investigate alert",
  "what caused this alert", "triage alert", "explain this firing", "alert
  went off", "got paged".
---

# Investigating Alerts in DataHippo

## Prerequisites

- The DataHippo MCP server (`datahippo:*`) is connected and authenticated.
- The user's project has alert rules configured and has received at least one
  triggered alert.

## When to use

- User asks why an alert fired or what caused it.
- User wants to triage, investigate, or explain an alert.
- User pastes an alert notification, links to an alert, or mentions being paged.
- User asks about recent alerting activity or wants an alert summary.

## Do NOT use when

- The user wants to **create or modify** an alert rule — use the alert-creation
  skill.
- The user is asking a general question about how alerting works (answer
  directly).
- The user wants to **create a dashboard** — use the dashboard skill, though
  alert investigation results may inform widget design.

## Workflow

### 1. Fetch the alert and its rule

Start by understanding what fired and what it monitors.

**List recent alerts:**

```
datahippo:list → { resource: "alerts" }
```

Identify the alert the user is asking about (by name, time, or ID).

**Get the alert rule:**

```
datahippo:get → { resource: "alert_rule", rule_id: "<rule_id>" }
```

The rule tells you:
- The **signal** being monitored (metric name, PromQL expression, or query)
- The **threshold** and **condition** (e.g. `> 500ms for 5m`)
- The **evaluation window**
- Which **services** or **labels** are in scope

### 2. Determine the fire window

From the alert's `fired_at` timestamp, define the investigation window:

- **Fire window**: The period during which the threshold was breached.
- **Context window**: `fired_at ± 15 minutes` — use this for all correlating
  queries to catch leading and trailing signals.

### 3. Confirm the breach

Query the underlying signal to verify and visualize the breach.

**For metric-based alerts (PromQL):**

```
datahippo:analyze → {
  analysis: "otel_metrics",
  metric_name: "<metric from rule>",
  from: "<context_start>",
  to: "<context_end>",
  step: 60,
  ...filters from rule...
}
```

**For span/log-based alerts (widget_query):**

```
datahippo:analyze → {
  analysis: "widget_query",
  query: { ...query config from the rule... },
  time_range: { from: "<context_start>", to: "<context_end>" }
}
```

Confirm the signal did cross the threshold, and note the exact time and
magnitude of the breach.

### 4. Correlate with neighboring signals

Search for concurrent anomalies that may explain the breach.

**Search logs around the fire window:**

```
datahippo:search → {
  source: "logs",
  severity: "error,warn",
  start_time: "<context_start>",
  end_time: "<context_end>",
  service: "<service from rule>"
}
```

**List traces with errors in the fire window:**

```
datahippo:list → {
  resource: "traces",
  service: "<service>",
  status: "error",
  start_time: "<context_start>",
  end_time: "<context_end>",
  limit: 20
}
```

**Check recent exceptions:**

```
datahippo:list → { resource: "exceptions", status: "unresolved", limit: 10 }
```

If an exception looks related, get its details:

```
datahippo:get → { resource: "exception", exception_id: "<id>" }
```

### 5. Check for recent deployments

A new deployment is one of the most common causes of alert firings.

```
datahippo:list → {
  resource: "service_versions",
  service: "<service>",
  limit: 5
}
```

If a version was deployed shortly before the fire window, flag it as a likely
cause. Optionally compare the versions:

```
datahippo:analyze → {
  analysis: "compare_versions",
  service: "<service>",
  baseline: "<previous_version>",
  comparison: "<new_version>"
}
```

### 6. Run root cause analysis (if applicable)

If the investigation surfaced an exception, run AI-powered root cause analysis:

```
datahippo:analyze → {
  analysis: "root_cause",
  exception_id: "<exception_id>"
}
```

This provides a structured explanation of the exception's likely cause and
suggested fix.

If no specific exception was found but faults are suspected:

```
datahippo:analyze → {
  analysis: "detect_faults",
  service: "<service>"
}
```

### 7. Synthesize and present findings

Rank the likely causes by evidence strength and present them clearly:

1. **Primary cause** — the most strongly supported explanation (e.g. "A new
   deployment of `api-service v2.4.1` at 14:32 UTC introduced a regression
   causing 5xx errors to spike from 0.1% to 12%").

2. **Supporting evidence** — list each signal that corroborates the finding:
   - Metric breach details (exact values, duration)
   - Correlated error logs (with timestamps and messages)
   - Related exception stack traces
   - Deployment timeline

3. **Alternative hypotheses** — if the primary cause isn't definitive, list
   other possibilities with their evidence.

4. **Suggested remediation** — actionable next steps:
   - Roll back to previous version
   - Fix the identified code path
   - Adjust the alert threshold if it's too sensitive
   - Add a runbook or dashboard for faster future triage

## Guardrails

1. **Always fetch the rule first.** You cannot investigate an alert without
   understanding what it monitors. The rule defines the signal, threshold, and
   scope.
2. **Time-bound all correlating queries.** Use the fire window ± 15 minutes.
   Unbounded queries return irrelevant noise and waste tokens.
3. **Present evidence, not speculation.** Every cause you cite must be backed
   by data from a tool call. If the data is ambiguous, say so.
4. **Don't modify the alert rule during investigation.** Investigation is
   read-only. If tuning is needed, suggest it as a remediation step.
5. **Respect the user's urgency.** Alert investigation is often time-sensitive.
   Prioritize the fastest path to root cause — skip optional steps if the cause
   is obvious after step 4.
6. **Never hardcode tool schemas.** The `datahippo:*` MCP server is the source
   of truth for parameter shapes — read its tool descriptors at call time.
