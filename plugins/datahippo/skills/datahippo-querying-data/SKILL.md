---
name: datahippo-querying-data
description: >-
  Run ad-hoc queries against traces, logs, and metrics stored in DataHippo.
  Use this skill whenever the user asks to query, search, filter, or inspect
  observability data — "show me errors", "query logs for timeout",
  "what's the p99 for checkout", "find traces where status is 500",
  "how many requests hit /api/users in the last hour", "list slow spans",
  "count errors by service", or any question about what happened in production.
  Activate even if they don't say "DataHippo" — any mention of traces, logs,
  spans, metrics, latency, error rates, or request counts is enough.
---

# Querying Observability Data

Query traces, logs, and metrics in DataHippo using the MCP tools. This skill
covers everything from simple text searches to complex aggregated time-series
queries.

## Prerequisites

- The DataHippo MCP server must be connected and authenticated.
- Confirm the server is reachable by calling `datahippo:list` with
  `resource: "services"` — if it returns data, you are good to go.

## When to use

- User asks to **search** logs or traces by keyword, attribute, or time range.
- User asks for **metrics** — p50/p95/p99 latencies, error rates, throughput,
  request counts, or any OTel metric.
- User asks to **find traces** matching conditions (status code, service,
  duration, route, attribute values).
- User asks to **count**, **aggregate**, or **break down** observability signals
  (e.g. "errors per service", "requests by endpoint").
- User asks to **inspect** a specific trace, log entry, or span.
- User mentions **time ranges** like "last hour", "since yesterday", "between
  Monday and Wednesday".

## Do NOT use when

- User asks to **create or modify** dashboards, alerts, or prompts — use the
  datahippo-creating-alerts skill or the `datahippo:execute` tool directly.
- User asks for **platform documentation** — use the datahippo-searching-docs
  skill.
- User asks to **delete** resources — use `datahippo:delete` directly.

## Workflow

### Step 1: Determine the signal type

Classify the user's question into one of three signal types:

| Signal   | Clues                                                        |
|----------|--------------------------------------------------------------|
| Traces   | spans, requests, latency, duration, status codes, routes     |
| Logs     | log messages, severity, error/warn/info, log body text       |
| Metrics  | counters, gauges, histograms, p99, rate, OTel metric names   |

If ambiguous, ask the user. If still unclear, start with traces (most common).

### Step 2: Discover available attributes and metrics

**Always discover before querying.** Never guess attribute names or metric names.

- **Trace attributes**: call `datahippo:list` with `resource: "trace_attribute_keys"`.
  Then call with `resource: "trace_attribute_values"` and `key: "<attribute>"` to
  see valid values for a specific key.
- **Log attributes**: call `datahippo:list` with `resource: "log_attribute_keys"`.
  Then call with `resource: "log_attribute_values"` and `key: "<attribute>"`.
- **Metric names**: call `datahippo:list` with `resource: "metric_names"`. Use the
  `prefix` parameter to narrow results (e.g. `prefix: "http."` for HTTP metrics).
- **Services**: call `datahippo:list` with `resource: "services"` to get valid
  service names when the user references a service.

### Step 3: Choose the right tool

Pick the **simplest tool** that answers the question:

| Need                                        | Tool & variant                                           |
|---------------------------------------------|----------------------------------------------------------|
| Full-text search in logs                    | `datahippo:search` with `source: "logs"`                 |
| Full-text search in LLM prompts/completions | `datahippo:search` with `source: "llm_requests"`         |
| Browse/filter traces by attributes          | `datahippo:list` with `resource: "traces"`               |
| Fetch a single trace by ID                  | `datahippo:get` with `resource: "trace"`                 |
| Fetch a single log by ID                    | `datahippo:get` with `resource: "log"`                   |
| Get surrounding log context                 | `datahippo:get` with `resource: "log_context"`           |
| OTel metric time series (p99, rate, etc.)   | `datahippo:analyze` with `analysis: "otel_metrics"`      |
| Custom aggregate on spans or logs           | `datahippo:analyze` with `analysis: "widget_query"`      |
| API endpoint summary                        | `datahippo:analyze` with `analysis: "endpoint_summary"`  |

**Decision rules:**
- For pre-defined OTel metrics (counters, histograms, gauges) → use `otel_metrics`.
- For custom aggregations over raw span/log data (e.g. "count errors grouped by
  route where service = api") → use `widget_query`.
- For simple text matching in logs → use `datahippo:search`.
- For browsing traces with attribute filters → use `datahippo:list`.

### Step 4: Execute the query

Build the tool call using only attributes and metric names confirmed in Step 2.

**Time range handling:**
- If the user specifies a time range, convert it to ISO 8601 timestamps or use
  relative expressions (`"now-1h"`, `"now-24h"`) depending on the tool.
- `datahippo:search` (logs) accepts `time_range` as `"15m"`, `"1h"`, `"24h"`,
  `"7d"`, `"30d"`, or absolute `start_time`/`end_time`.
- `datahippo:analyze` (widget_query) accepts a `time_range` object with `from`
  and `to` fields supporting relative expressions like `"now-1h"`.
- `datahippo:analyze` (otel_metrics) accepts `from` and `to` as ISO 8601.
- Default to last 1 hour if no time range is specified.

**Refer to the MCP server tool schemas for exact parameter shapes** — read them
from the tool descriptors at call time. Do not memorize or hardcode schemas.

### Step 5: Present results and offer drill-downs

Format results clearly:
- **Traces**: show trace ID, service, duration, status. Offer to fetch full trace
  detail via `datahippo:get` with `resource: "trace"`.
- **Logs**: show timestamp, severity, service, body excerpt. Offer to fetch
  surrounding context via `datahippo:get` with `resource: "log_context"`.
- **Metrics**: present time-series data with units. Offer to break down by
  additional dimensions or change the time window.
- **Aggregates**: present as a table or summary. Offer to drill into individual
  traces/logs that contribute to the aggregate.

If the user references a trace ID or log ID from the results, immediately fetch
the full detail without asking for confirmation.

## Guardrails

1. **Always discover before querying.** Never assume attribute names, metric
   names, or service names exist. Call `datahippo:list` to discover them first.
   This avoids empty results caused by typos or incorrect assumptions.

2. **Prefer otel_metrics for metric time series.** When the user asks about a
   named metric (e.g. `http.server.duration`), use `datahippo:analyze` with
   `analysis: "otel_metrics"`. Only fall back to `widget_query` when you need
   custom aggregations that `otel_metrics` cannot express.

3. **Use widget_query for custom ClickHouse aggregates.** When the question
   requires grouping, filtering, or aggregating raw span/log columns in ways
   that `otel_metrics` doesn't support, use `widget_query`. The `table` field
   must be one of `"spans"`, `"logs"`, or `"metrics"`.

4. **Three-way no-data handling.** If a query returns no results:
   - Check whether the attribute/metric name exists (re-run discovery).
   - Check whether the time range is too narrow — widen it and retry.
   - If still empty, tell the user no matching data was found and suggest
     alternative filters or a broader time window.

5. **Respect limits.** Default to reasonable limits (10–50 results). Only
   increase when the user explicitly asks for more. Never request more than the
   tool's maximum.

6. **Do not fabricate data.** If the MCP tool returns an error or unexpected
   format, report the error to the user. Do not invent sample data.
