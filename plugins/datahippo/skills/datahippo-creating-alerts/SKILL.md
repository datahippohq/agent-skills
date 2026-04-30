---
name: datahippo-creating-alerts
description: >-
  Create and configure alert rules in DataHippo from natural language.
  Use this skill whenever the user wants to set up monitoring or alerting —
  "alert me when error rate exceeds 5%", "notify if p99 latency goes above
  500ms", "page me on Slack when checkout fails", "set up monitoring for
  the payments service", "create an alert for disk usage", "warn me if
  requests drop below 10 per minute", or any request to be notified about
  a condition on their observability data. Activate even if they don't say
  "alert" — phrases like "let me know when", "watch for", "monitor",
  or "tell me if" all qualify.
---

# Creating Alert Rules

Create alert rules in DataHippo from natural-language descriptions. This skill
handles the full lifecycle: parsing intent, discovering attributes, checking for
duplicates, assembling the configuration, and saving it.

## Prerequisites

- The DataHippo MCP server must be connected and authenticated.
- The project must have at least one notification channel configured. If none
  exist, inform the user and offer to help them set one up via
  `datahippo:execute` with `resource: "notification_channel"`.

## When to use

- User asks to **create an alert** or **alert rule** for any signal type.
- User asks to be **notified**, **paged**, or **warned** when a condition is met.
- User says **"monitor"**, **"watch for"**, or **"let me know when"** followed by
  an observable condition.
- User asks to **set up monitoring** for a service, endpoint, or metric.

## Do NOT use when

- User asks to **query** or **inspect** existing data — use the
  datahippo-querying-data skill.
- User asks to **view** or **list** existing alerts — call `datahippo:list` with
  `resource: "alerts"` or `resource: "alert_rules"` directly.
- User asks to **delete** an alert rule — use `datahippo:delete` directly.
- User asks for **platform documentation** — use the datahippo-searching-docs
  skill.

## Workflow

### Step 1: Parse intent

Extract the following from the user's request:

| Field           | Description                                        | Example                         |
|-----------------|----------------------------------------------------|---------------------------------|
| **Signal**      | What to monitor (metric, error rate, latency, etc) | "p99 latency"                   |
| **Condition**   | Threshold direction and value                      | "above 500ms"                   |
| **Scope**       | Service, endpoint, or environment                  | "checkout service in production" |
| **Severity**    | How critical (warning, error, critical)            | "critical"                      |
| **Channel**     | Where to send notifications                        | "Slack", "PagerDuty"            |

If any required field is ambiguous, ask the user before proceeding. Do not guess
threshold values or severity levels.

### Step 2: Discover attributes

Confirm that referenced metrics, services, and attributes actually exist:

- **Metric names**: call `datahippo:list` with `resource: "metric_names"` (use
  `prefix` to narrow). Verify the exact metric name the user intends.
- **Services**: call `datahippo:list` with `resource: "services"` to confirm the
  service name.
- **Trace attribute keys**: call `datahippo:list` with
  `resource: "trace_attribute_keys"` if the alert condition references span
  attributes.
- **Log attribute keys**: call `datahippo:list` with
  `resource: "log_attribute_keys"` if the condition references log attributes.

Use the discovered, canonical OTel attribute names in the alert config — never
use user-provided free-text attribute names without validation.

### Step 3: Check for duplicate alert rules

Call `datahippo:list` with `resource: "alert_rules"` and scan the results for
existing rules that cover the same signal, scope, and threshold direction.

- If an **exact duplicate** exists, tell the user and show the existing rule.
  Offer to update it instead of creating a new one.
- If a **similar but different** rule exists (e.g. same metric, different
  threshold), inform the user and ask whether they want a separate rule.

### Step 4: Build the alert configuration

Assemble the alert rule parameters for `datahippo:execute`. The exact schema
depends on the signal type — **read the MCP tool descriptor for
`datahippo:execute`** at call time for the current parameter shape. Do not
hardcode schemas.

Key fields to populate:

- **`resource`**: `"alert_rule"`
- **`action`**: `"create"`
- **`params`**: object containing:
  - `name` — descriptive name (e.g. "High p99 latency on checkout")
  - `rule_type` — the type of alert rule (metric-based, log-based, etc.)
  - `query_config` — the query that defines what to monitor
  - `threshold` — numeric threshold value
  - `threshold_type` — `"above"` or `"below"`
  - `severity` — `"warning"`, `"error"`, or `"critical"`
  - `notification_channel_ids` — list of channel IDs from Step 5
  - `evaluation_window` — how often to evaluate (e.g. `"5m"`, `"15m"`)

**Default severity to `"warning"`** unless the user explicitly requests a
different level.

### Step 5: Resolve notification channels

Call `datahippo:list` with `resource: "notification_channels"` to get the list
of configured channels.

- If the user named a specific channel (e.g. "Slack"), match it by type or name
  in the results and use its ID.
- If the user didn't specify a channel, present the available channels and ask
  which one(s) to use.
- If no channels are configured, stop and inform the user. Offer to help them
  configure one via `datahippo:execute` with
  `resource: "notification_channel"`, `action: "configure"`.

### Step 6: Preview the configuration

Before saving, present the full alert rule configuration to the user in a
readable format:

```
Alert Rule Preview
──────────────────
Name:         High p99 latency on checkout
Signal:       http.server.duration (p99)
Condition:    above 500ms
Scope:        service = checkout, environment = production
Severity:     warning
Eval window:  5m
Notify via:   #ops-alerts (Slack)
```

Ask for explicit confirmation: **"Does this look correct? I'll create it once
you confirm."**

Do not proceed without user confirmation.

### Step 7: Save the alert rule

After confirmation, call `datahippo:execute` with:
- `resource: "alert_rule"`
- `action: "create"`
- `params`: the assembled configuration object

If the call succeeds, confirm to the user with the created rule ID and a
summary. If it fails, report the error and suggest fixes.

## Guardrails

1. **Strict inputs over guessing.** Never fabricate metric names, attribute
   values, or service names. Always discover via `datahippo:list` first. If a
   metric doesn't exist, tell the user instead of creating a broken alert.

2. **Always check for duplicates.** Redundant alerts cause notification fatigue.
   List existing rules and compare before creating new ones.

3. **Default severity is warning.** Only escalate to `"error"` or `"critical"`
   when the user explicitly requests it. Over-escalation desensitizes on-call
   teams.

4. **Preview before save.** Always show the user what will be created and wait
   for explicit confirmation. Alert rules trigger real notifications — a
   misconfigured rule can page people unnecessarily.

5. **Use OTel attribute names only.** The alert query must reference canonical
   OpenTelemetry attribute names (e.g. `http.server.duration`, not "latency";
   `service.name`, not "service"). Validate against discovered attribute keys.

6. **One alert per request.** If the user asks for multiple alerts in one
   message (e.g. "alert on latency AND error rate"), create them sequentially,
   previewing each one individually.

7. **Do not modify existing rules without asking.** If duplicate detection
   reveals an existing rule, always ask the user whether to update it or create
   a new one. Never silently overwrite.
