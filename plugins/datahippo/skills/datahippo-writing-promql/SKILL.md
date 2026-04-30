---
name: datahippo-writing-promql
description: >-
  Write PromQL expressions for DataHippo dashboard widgets and metric queries.
  Use when the user asks to write a PromQL query, compute a rate or increase of
  a metric, show CPU/memory/latency as a chart, calculate histogram quantiles,
  build a PromQL expression, graph a metric over time, or mentions "promql for".
  Also use when a user asks about charting or graphing any OTEL metric — even if
  they don't say "PromQL" — because metric widgets require PromQL under the
  hood. Trigger phrases: "rate of X metric", "show CPU usage", "histogram
  quantile", "write a promql query", "promql for", "graph latency".
---

# Writing PromQL for DataHippo

DataHippo uses a custom DataFusion-based PromQL engine — not Prometheus. The
supported function set overlaps heavily with Prometheus but is **not identical**.
Always validate expressions against the supported list below before delivering
them.

## Prerequisites

- The DataHippo MCP server (`datahippo:*`) is connected and authenticated.
- The user's project is ingesting OpenTelemetry metrics.

## When to use

- User asks for a PromQL query or expression.
- User wants to visualize a metric (rate, histogram, gauge, counter).
- User mentions charting CPU, memory, latency, error rate, request throughput,
  or any OTEL metric — even without explicitly saying "PromQL".
- User is composing or debugging a widget query that targets the `metrics` data
  source.

## Do NOT use when

- The user is querying **spans or logs** — those use the widget_query config
  (structured ClickHouse-style queries via `datahippo:analyze` widget_query),
  not PromQL. Use the dashboard-creation skill instead.
- The user wants to create or modify an alert rule — use the alert skill.
- The question is about the PromQL engine internals or codebase — answer from
  your own knowledge or search the repo.

## Supported PromQL functions

### Range-vector functions

`rate`, `increase`, `delta`, `irate`, `idelta`, `deriv`, `changes`, `resets`

### Aggregation-over-time functions

`avg_over_time`, `min_over_time`, `max_over_time`, `sum_over_time`,
`count_over_time`, `last_over_time`, `stddev_over_time`, `stdvar_over_time`,
`absent_over_time`, `present_over_time`, `quantile_over_time`,
`mad_over_time`, `predict_linear`

### Aggregation operators

`sum`, `avg`, `min`, `max`, `count`, `stddev`, `stdvar`, `group`, `topk`,
`bottomk`, `quantile`, `count_values`

### Other functions

`histogram_quantile`, `absent`, `label_replace`, `label_join`, `sort`,
`sort_desc`, `scalar`, `vector`, `pi`, `time`, `timestamp`, `abs`, `ceil`,
`floor`, `round`, `clamp`, `clamp_min`, `clamp_max`, `ln`, `log2`, `log10`,
`exp`, `sqrt`, `sgn`, `deg`, `rad`, `acos`, `acosh`, `asin`, `asinh`,
`atan`, `atanh`, `cos`, `cosh`, `sin`, `sinh`, `tan`, `tanh`

### Not supported

`holt_winters`, `days_in_month`, `day_of_month`, `day_of_week`,
`day_of_year`, `hour`, `minute`, `month`, `year`. Do **not** use these.

## Metric naming

DataHippo stores metrics using **OTEL semantic names** with dot separators
(e.g. `k8s.container.cpu_limit`, `http.server.request.duration`). A Prometheus
mapping layer lets PromQL reference these as-is — you do **not** need to
convert dots to underscores. Always use the OTEL name exactly as stored.

## Workflow

### 1. Identify the measurement intent

Ask (or infer): What does the user want to measure? A rate? A percentile? A
gauge value? A ratio of two counters?

### 2. Discover available metrics

Call `datahippo:list` with `resource: "metric_names"` to find metrics that
match the user's intent. Use the `prefix` filter to narrow results:

```
datahippo:list  →  { resource: "metric_names", prefix: "http." }
```

If the initial prefix yields no results, broaden or try related prefixes
(`k8s.`, `process.`, `system.`, `rpc.`, `db.`).

### 3. Compose the PromQL expression

Build the expression using only supported functions. Common patterns:

**Per-second rate of a counter:**
```promql
rate(http.server.request.duration_count[5m])
```

**95th percentile from a histogram:**
```promql
histogram_quantile(0.95, sum by (le) (rate(http.server.request.duration_bucket[5m])))
```

**Ratio (error rate):**
```promql
sum(rate(http.server.request.duration_count{http_status_code=~"5.."}[5m]))
/
sum(rate(http.server.request.duration_count[5m]))
```

**Average gauge value by label:**
```promql
avg by (k8s_pod_name) (k8s.container.memory_usage)
```

### 4. Validate the expression

Before delivering, verify every function and operator in the expression appears
in the Supported PromQL functions section above. If it doesn't, rewrite.

### 5. Suggest a widget configuration

When the PromQL is destined for a dashboard widget, recommend:

- **Widget type**: `timeseries` for rates/trends, `stat` for single current
  values, `table` for multi-label breakdowns, `histogram` for distribution
  shapes.
- **Interval**: Match the range vector window (e.g. `[5m]` pairs with a 5m
  step or auto).
- **Legend template**: Use `{{label_name}}` for multi-series charts.

If the user wants to create the widget, hand off to the dashboard-creation
skill or use `datahippo:execute` with `resource: "dashboard"`,
`action: "create_widget"`.

## Guardrails

1. **Always discover metric names first.** Never guess a metric name — call
   `datahippo:list` metric_names. Real metric names look like
   `http.server.request.duration`, not `http_requests_total`.
2. **Use OTEL names as stored.** The PromQL engine maps them automatically.
   Do not manually replace dots with underscores.
3. **Avoid unsupported functions.** If the user asks for something that requires
   `holt_winters` or calendar functions, explain the limitation and suggest an
   alternative (e.g. `predict_linear` instead of `holt_winters`).
4. **Label names in filters use underscores.** While metric names use dots,
   label matchers use the Prometheus-convention underscore form
   (e.g. `{service_name="api"}`).
5. **Range vector windows matter.** For `rate`/`increase`, the window must be
   at least 2× the scrape interval. When in doubt, default to `[5m]`.
6. **Never hardcode tool schemas.** The `datahippo:*` MCP server is the source
   of truth for parameter shapes — read its tool descriptors at call time.
