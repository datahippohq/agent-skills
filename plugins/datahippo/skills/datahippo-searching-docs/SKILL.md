---
name: datahippo-searching-docs
description: >-
  Look up DataHippo platform documentation using MCP resources.
  Use this skill whenever the user asks how DataHippo works, needs setup
  instructions, or wants API/SDK references — "how do I send traces to
  DataHippo", "where in the docs does it explain routing", "what's the API
  for prompts", "how to set up the Python SDK", "find docs for session
  telemetry", "what models does Flow support", "how does the LLM gateway
  work", or any question about DataHippo concepts, features, or integration.
  Activate even if they don't say "docs" — any conceptual or how-to question
  about DataHippo that isn't a data query or mutation qualifies.
---

# Searching DataHippo Documentation

Answer questions about the DataHippo platform by fetching documentation from
MCP resources. The platform documentation is published as `agent://` URIs and
should always be consulted before falling back to web search.

## Prerequisites

- The DataHippo MCP server must be connected and authenticated.
- MCP resources must be accessible via `FetchMcpResource` with server
  `project-0-fixate-datahippo`.

## When to use

- User asks **how** to use a DataHippo feature (e.g. "how do I set up alerts?").
- User asks **what** a DataHippo concept is (e.g. "what is Flow?", "what are
  session profiles?").
- User asks for **API references**, **SDK setup**, or **integration guides**.
- User asks **where in the docs** something is explained.
- User asks about **supported models**, **routing**, **prompt management**,
  or any Flow/Watch feature.
- User needs the **MCP tool reference** (what tools exist, what parameters they
  accept).

## Do NOT use when

- User asks to **query live data** (traces, logs, metrics) — use the
  datahippo-querying-data skill.
- User asks to **create or modify** resources (alerts, dashboards, prompts) —
  use the datahippo-creating-alerts skill or call `datahippo:execute` directly.
- User asks a question **unrelated to DataHippo** — do not use this skill for
  general programming or DevOps questions.

## MCP Resource Map

The following `agent://` resources are available. Each is fetched via
`FetchMcpResource` with server `project-0-fixate-datahippo`.

### General

| URI                  | Content                                            |
|----------------------|----------------------------------------------------|
| `agent://overview`   | Platform summary, architecture, common workflows   |
| `agent://tools`      | Reference for all 6 MCP tools (search, list, get, analyze, execute, delete) |
| `agent://libraries`  | SDK and library reference (Python, JS/TS, Go, etc) |

### Watch (APM / Observability)

| URI                    | Content                                          |
|------------------------|--------------------------------------------------|
| `agent://watch-apm`    | APM overview: traces, spans, metrics, exceptions |

### Flow (LLM Gateway)

| URI                                | Content                              |
|------------------------------------|--------------------------------------|
| `agent://flow-getting-started`     | Quick-start guide for Flow           |
| `agent://flow-features`            | Feature overview (caching, scoring, etc) |
| `agent://flow-routing`             | Model routing and fallback config    |
| `agent://flow-prompt-management`   | Prompt versioning, rollouts, deploy  |
| `agent://flow-session-telemetry`   | Session tracking and replay          |
| `agent://flow-supported-models`    | Supported LLM providers and models   |
| `agent://flow-gateway-endpoint`    | Gateway endpoint (application-side)  |
| `agent://flow-management-api`      | Management API reference             |

## Workflow

### Step 1: Identify the domain

Map the user's question to the most specific resource:

| User is asking about…                                 | Fetch this resource first            |
|-------------------------------------------------------|--------------------------------------|
| Platform overview, what is DataHippo, getting started  | `agent://overview`                   |
| MCP tools, tool parameters, how to call a tool         | `agent://tools`                      |
| Traces, spans, APM, exceptions, profiling              | `agent://watch-apm`                  |
| SDKs, client libraries, instrumenting an app           | `agent://libraries`                  |
| LLM gateway basics, first setup                        | `agent://flow-getting-started`       |
| LLM features (caching, scoring, evaluations)           | `agent://flow-features`              |
| Model routing, fallbacks, load balancing               | `agent://flow-routing`               |
| Prompt versioning, deployment, rollouts                | `agent://flow-prompt-management`     |
| Session tracking, conversation replay                  | `agent://flow-session-telemetry`     |
| Which models are supported, provider compatibility     | `agent://flow-supported-models`      |
| Gateway endpoint URL, request format                   | `agent://flow-gateway-endpoint`      |
| Management API, REST endpoints                         | `agent://flow-management-api`        |

If the question spans multiple domains, fetch the most relevant resource first,
then fetch additional resources as needed.

### Step 2: Fetch the resource

Call `FetchMcpResource` with:
- `server`: `"project-0-fixate-datahippo"`
- `uri`: the `agent://` URI identified in Step 1

Read the returned content carefully. The resources are markdown documents that
contain the authoritative answer.

### Step 3: Extract and present the answer

- Pull out the specific section(s) that answer the user's question.
- **Cite the resource URI** so the user knows where the information comes from
  (e.g. "According to `agent://flow-routing`…").
- If the answer requires combining information from multiple resources, fetch
  each one and synthesize.
- Keep the response focused — do not dump the entire resource content. Extract
  only what the user needs.

### Step 4: Fall back to web search if needed

If the `agent://` resources do not contain the answer:

1. Try `datahippo:search` with `source: "web"` and a targeted query about the
   DataHippo feature in question.
2. If web search also fails, tell the user that the topic is not covered in the
   available documentation and suggest they check the DataHippo web console or
   contact support.

## Guardrails

1. **Always fetch from MCP resources first.** The `agent://` resources are the
   canonical, up-to-date documentation. Never rely on training data or prior
   knowledge about DataHippo features — always fetch and read the resource
   before answering.

2. **Route to the most specific resource.** Do not always start with
   `agent://overview`. If the user asks about prompt management, go straight to
   `agent://flow-prompt-management`. Use the domain mapping table above.

3. **Cite your source.** Every factual claim about DataHippo must reference the
   `agent://` URI it came from. This lets the user verify the information.

4. **Do not fabricate documentation.** If a resource does not contain the answer,
   say so. Do not invent API endpoints, parameters, or configuration options.

5. **Fall back to web search, not guessing.** If the MCP resources don't cover
   the topic, use `datahippo:search` with `source: "web"` before giving up.
   Never make up answers to fill the gap.

6. **Separate docs from live data.** This skill answers "how does X work?"
   questions. If the user shifts to "show me X in my data", switch to the
   datahippo-querying-data skill.
