# UpTraf: MCP server and SDKs

[![npm: uptraf-mcp](https://img.shields.io/npm/v/uptraf-mcp?label=uptraf-mcp)](https://www.npmjs.com/package/uptraf-mcp)
[![npm: uptraf](https://img.shields.io/npm/v/uptraf?label=npm%20uptraf)](https://www.npmjs.com/package/uptraf)
[![PyPI: uptraf](https://img.shields.io/pypi/v/uptraf?label=pypi%20uptraf)](https://pypi.org/project/uptraf/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![uptraf/uptraf MCP server](https://glama.ai/mcp/servers/uptraf/uptraf/badges/score.svg)](https://glama.ai/mcp/servers/uptraf/uptraf)

Official open-source tools for [UpTraf](https://uptraf.com/?utm_source=github&utm_medium=readme&utm_campaign=oss), a self-serve platform for website traffic that SimilarWeb counts. Order visits by country, traffic source and engagement, and pay from $1 per 1,000 visits. A free test is included.

| Package | What it is | Install |
|---|---|---|
| [`uptraf-mcp`](mcp) | MCP server for Claude, Cursor, VS Code, Windsurf and other AI assistants | `npx -y uptraf-mcp` |
| [`uptraf` (npm)](js) | TypeScript / JavaScript client, zero dependencies | `npm i uptraf` |
| [`uptraf` (PyPI)](python) | Python client | `pip install uptraf` |

## What you can do

- **Audit any domain.** Check reachability and whether SimilarWeb shows the site: monthly visits, global and country rank, bounce rate, channels and top countries.
- **Quote a campaign.** Get the price and day-by-day plan for a visit volume, a duration and a country split, with checks of the minimum visits each country needs.
- **Run campaigns.** Create, tune, pause, resume and cancel campaigns, and export daily stats as CSV.
- **Manage the wallet.** Check the balance and top up with crypto. Cancelling a campaign returns its unspent money to the wallet.

Audits, pricing and quotes work without an account. Account tools need an API key (`ut_live_...`) from the [dashboard](https://uptraf.com/dashboard/api?utm_source=github&utm_medium=readme&utm_campaign=oss).

## MCP quick start

**Claude Code**

```bash
claude mcp add uptraf -e UPTRAF_API_KEY=ut_live_... -- npx -y uptraf-mcp
```

**Claude Desktop, Cursor, Windsurf** (`claude_desktop_config.json`, `~/.cursor/mcp.json`, ...)

```json
{
  "mcpServers": {
    "uptraf": {
      "command": "npx",
      "args": ["-y", "uptraf-mcp"],
      "env": { "UPTRAF_API_KEY": "ut_live_..." }
    }
  }
}
```

**Docker**

```bash
docker run -i --rm -e UPTRAF_API_KEY=ut_live_... ghcr.io/uptraf/uptraf-mcp
```

The image is built for linux/amd64 and linux/arm64. In an MCP client config use `"command": "docker"` with `"args": ["run", "-i", "--rm", "-e", "UPTRAF_API_KEY", "ghcr.io/uptraf/uptraf-mcp"]`.

**Remote server (no install).** Use streamable HTTP at `https://uptraf.com/api/mcp` and send the `X-API-Key` header for account tools.

Then ask: *"Is example.com visible on SimilarWeb? Quote 30,000 visits over 14 days, 70% US and 30% UK."*

## Try it on Glama

The server is listed on [Glama](https://glama.ai/mcp/servers/uptraf/uptraf). There you can browse its tools and check its quality score, and test it online with the [MCP Inspector](https://glama.ai/mcp/inspector) before installing.

## SDK quick start

```ts
import { UpTraf } from "uptraf";

const uptraf = new UpTraf({ apiKey: process.env.UPTRAF_API_KEY });
const quote = await uptraf.quote({ total_visits: 30000, duration_days: 14, countries: [{ code: "US", weight_pct: 100 }] });
```

```python
from uptraf import UpTraf

uptraf = UpTraf()  # reads UPTRAF_API_KEY
print(uptraf.audit_domain("example.com")["similarweb"])
```

## Links

- Website: [uptraf.com](https://uptraf.com/?utm_source=github&utm_medium=readme&utm_campaign=oss)
- API reference (OpenAPI): [uptraf.com/api/docs](https://uptraf.com/api/docs)
- Overview for LLMs: [uptraf.com/llms.txt](https://uptraf.com/llms.txt)
- Support: support@uptraf.com

MIT licensed.
