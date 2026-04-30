# DataHippo Agent Skills

Official DataHippo skills for Claude Code, Codex, Cursor, and the skills.sh ecosystem.

## Skills

| Skill | Description |
|-------|-------------|
| [datahippo-querying-data](plugins/datahippo/skills/datahippo-querying-data/SKILL.md) | Run ad-hoc queries against traces, logs, and metrics to answer observability questions. |
| [datahippo-writing-promql](plugins/datahippo/skills/datahippo-writing-promql/SKILL.md) | Write PromQL expressions for dashboard widgets, leveraging DataHippo's DataFusion engine. |
| [datahippo-creating-alerts](plugins/datahippo/skills/datahippo-creating-alerts/SKILL.md) | Create alert rules from natural-language intent — thresholds, error rates, latency, absent data. |
| [datahippo-investigating-alerts](plugins/datahippo/skills/datahippo-investigating-alerts/SKILL.md) | Diagnose why an alert fired by correlating metrics, traces, and logs around the fire window. |
| [datahippo-creating-dashboards](plugins/datahippo/skills/datahippo-creating-dashboards/SKILL.md) | Create dashboards from scratch, from templates, or by importing Grafana JSON. |
| [datahippo-diagnosing-services](plugins/datahippo/skills/datahippo-diagnosing-services/SKILL.md) | Cross-signal root cause analysis for service degradation — versions, profiles, exceptions, traces. |
| [datahippo-analyzing-llm](plugins/datahippo/skills/datahippo-analyzing-llm/SKILL.md) | Analyze LLM gateway costs, latency, model performance, and session quality. |
| [datahippo-managing-prompts](plugins/datahippo/skills/datahippo-managing-prompts/SKILL.md) | Manage prompt lifecycle — create configs, version, deploy, A/B test, rollback. |
| [datahippo-searching-docs](plugins/datahippo/skills/datahippo-searching-docs/SKILL.md) | Look up DataHippo documentation from built-in MCP resources. |

## Installation

### Claude Code

```
/plugin marketplace add datahippo/agent-skills
/plugin install datahippo@datahippo-skills
```

### Codex

1. Open the repository in Codex (restart if already running).
2. Run `/plugins` and install `datahippo` from the marketplace.

### Cursor

1. Add `https://github.com/datahippo/agent-skills` as a team marketplace in **Settings > Plugins**.
2. Install the `datahippo` plugin from the marketplace panel.

### skills.sh

```bash
npx skills add datahippo/agent-skills
```

## Repository Structure

```
.
├── .agents/plugins/marketplace.json
├── .claude-plugin/marketplace.json
├── .cursor-plugin/marketplace.json
├── .github/workflows/auto-version-bump.yml
├── AGENTS.md -> CLAUDE.md
├── CLAUDE.md
├── CONTRIBUTING.md
├── LICENSE
├── README.md
└── plugins/datahippo/
    ├── .claude-plugin/plugin.json
    ├── .codex-plugin/plugin.json
    ├── .cursor-plugin/plugin.json
    ├── hooks/
    └── skills/
        ├── datahippo-querying-data/
        ├── datahippo-writing-promql/
        ├── datahippo-creating-alerts/
        ├── datahippo-investigating-alerts/
        ├── datahippo-creating-dashboards/
        ├── datahippo-diagnosing-services/
        ├── datahippo-analyzing-llm/
        ├── datahippo-managing-prompts/
        └── datahippo-searching-docs/
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. See [LICENSE](LICENSE).
