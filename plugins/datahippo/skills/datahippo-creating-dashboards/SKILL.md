---
name: datahippo-creating-dashboards
description: >-
  Create, populate, and modify DataHippo dashboards and widgets. Use when the
  user asks to create a dashboard, make a monitoring dashboard, add a widget,
  import a Grafana dashboard, build a dashboard from a template, update an
  existing dashboard layout, or mentions "new dashboard". Also use when the user
  asks to visualize any combination of metrics, traces, or logs on a single
  screen — even if they don't say "dashboard" — because a dashboard is the
  standard way to do that. Trigger phrases: "create a dashboard for",
  "import this grafana dashboard", "add a widget to", "make a monitoring
  dashboard", "new dashboard", "dashboard from template".
---

# Creating Dashboards in DataHippo

## Prerequisites

- The DataHippo MCP server (`datahippo:*`) is connected and authenticated.
- The user's project has at least one data source (metrics, traces, or logs).

## When to use

- User asks to create or modify a dashboard.
- User asks to add, update, or remove a widget.
- User wants to build a monitoring view for a service, deployment, or domain.
- User mentions importing from Grafana or using a template.
- User asks to visualize multiple signals on one screen (even without saying
  "dashboard").

## Do NOT use when

- The user only needs a **single PromQL expression** without creating a widget
  — use the PromQL-writing skill instead.
- The user is setting up an **alert rule** — use the alert skill.
- The user is **investigating an alert** or incident — use the alert
  investigation skill.

## Key concepts

### Three creation paths

| Path | When to use | Primary tool call |
|------|-------------|-------------------|
| From scratch | Custom layout, unique requirements | `datahippo:execute` dashboard create → create_widget (×N) |
| From template | Standard use case (K8s, HTTP, DB…) | `datahippo:execute` dashboard create_from_template |
| Grafana import | User has an existing Grafana JSON | Platform UI only — guide the user |

### Widget types

| Type | Use for |
|------|---------|
| `timeseries` | Rates, trends, time-based metrics |
| `stat` | Single KPI or current value (add `stat_type: "gauge"` for gauge visual) |
| `table` | Multi-row breakdowns, top-N lists |
| `histogram` | Distribution shapes (latency buckets) |
| `pie` | Proportional breakdowns |
| `bar` | Categorical comparisons |
| `text` | Markdown notes, titles, separators |
| `geomap` | Location-based data |
| `trace_list` | Recent traces matching a filter |
| `error_list` | Recent errors / exceptions |
| `alert_rules` | Embedded alert-rule status panel |

### Query types by data source

- **Metrics → PromQL** in the widget's `promql` field.
- **Spans / Logs → widget_query config** (structured select/table/where_clause)
  via the widget's `query` field. See the `datahippo:analyze` widget_query
  schema for the exact shape.

## Workflow

### 1. Determine intent

Ask (or infer) which path applies:

- **New dashboard from scratch** → Step 2a
- **New dashboard from template** → Step 2b
- **Modify existing dashboard** → Step 2c

### 2a. From scratch

1. **Design the layout.** Decide which widgets are needed based on the user's
   requirements. Group related widgets logically (overview row, detail row).

2. **Create the dashboard:**

   ```
   datahippo:execute → {
     resource: "dashboard",
     action: "create",
     params: { name: "Service Overview", description: "..." }
   }
   ```

   Capture the returned `dashboard_id`.

3. **Add widgets.** For each widget, call:

   ```
   datahippo:execute → {
     resource: "dashboard",
     action: "create_widget",
     params: {
       dashboard_id: "<id>",
       widget_type: "timeseries",
       title: "Request Rate",
       promql: "sum(rate(http.server.request.duration_count[5m]))",
       ...
     }
   }
   ```

   For span/log widgets, use `query` (WidgetQueryConfig) instead of `promql`.

4. Repeat for each widget. Batch-create widgets when they are independent.

### 2b. From template

1. **List available templates:**

   ```
   datahippo:list → { resource: "dashboard_templates" }
   ```

2. **Choose the best match.** Compare template descriptions to the user's
   intent. If none match closely, fall back to from-scratch (Step 2a).

3. **Create from template:**

   ```
   datahippo:execute → {
     resource: "dashboard",
     action: "create_from_template",
     params: { template_id: "<id>", name: "My K8s Dashboard", ... }
   }
   ```

4. **Customize if needed.** After creation, add or update widgets to tailor
   the dashboard to the user's specific services or metrics.

### 2c. Modify existing dashboard

1. **Fetch the dashboard:**

   ```
   datahippo:get → { resource: "dashboard", dashboard_id: "<id>" }
   ```

2. **List current widgets:**

   ```
   datahippo:list → { resource: "widgets", dashboard_id: "<id>" }
   ```

3. **Add, update, or remove widgets as requested:**

   - **Add:** `datahippo:execute` → dashboard create_widget
   - **Update:** `datahippo:execute` → dashboard update_widget
   - **Remove:** `datahippo:delete` → widget (requires `dashboard_id` and
     `widget_id`)

4. **Optionally update dashboard metadata:**

   ```
   datahippo:execute → {
     resource: "dashboard",
     action: "update",
     params: { dashboard_id: "<id>", name: "...", description: "..." }
   }
   ```

### 3. Grafana import

DataHippo supports Grafana JSON import through the platform UI.

1. Tell the user to navigate to **Dashboards → Import** in the DataHippo UI.
2. They can paste a Grafana JSON model or upload a `.json` file.
3. The platform converts Grafana panels to DataHippo widgets automatically.
4. After import, offer to review and adjust widgets (follow Step 2c).

### 4. Verify

After creation or modification:

1. Fetch the dashboard with `datahippo:get` to confirm the layout.
2. List widgets with `datahippo:list` to verify all widgets are present.
3. Optionally run `datahippo:analyze` widget_query or otel_metrics on a
   widget's query to confirm it returns data.

## Composing widget queries

### Metric widgets (PromQL)

Follow the PromQL-writing skill's workflow to compose the expression. Pass it
in the widget's `promql` field.

### Span/log widgets (widget_query)

Use the `datahippo:analyze` widget_query schema. Key fields:

- `table`: `"spans"`, `"logs"`, or `"metrics"`
- `select`: Array of `SelectField` objects (`field`, `fn_name`, `args`, `expr`,
  `alias`)
- `where_clause`: ClickHouse SQL fragment for filtering
- `group_by`, `interval`, `order_by`, `limit`

Example — error count by service over time:

```json
{
  "table": "spans",
  "select": [
    { "field": "service.name", "alias": "service" },
    { "fn_name": "countIf", "args": ["status_code = 'ERROR'"], "alias": "errors" }
  ],
  "group_by": ["service.name"],
  "interval": "5m"
}
```

## Guardrails

1. **Always list templates first** when the user asks for a new dashboard.
   Prefer a matching template over building from scratch — it saves time and
   follows proven layouts.
2. **Use PromQL for metric widgets, widget_query for span/log widgets.** Never
   mix the two query types in a single widget.
3. **Discover metric names before writing PromQL.** Call `datahippo:list`
   metric_names — do not guess metric names.
4. **Never hardcode tool schemas.** The `datahippo:*` MCP server is the source
   of truth for parameter shapes — read its tool descriptors at call time.
5. **Confirm destructive actions.** Before deleting widgets, confirm with the
   user.
6. **Batch widget creation.** When adding multiple independent widgets, create
   them in parallel to reduce round trips.
