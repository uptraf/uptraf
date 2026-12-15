# uptraf-mcp

MCP server for [UpTraf](https://uptraf.com/?utm_source=npm&utm_medium=readme&utm_campaign=mcp). It lets Claude, Cursor, VS Code, Windsurf and other AI assistants check a site's SimilarWeb visibility, quote traffic campaigns and run them on your UpTraf account.

## Install

```bash
claude mcp add uptraf -e UPTRAF_API_KEY=ut_live_... -- npx -y uptraf-mcp
```

For Claude Desktop, Cursor or Windsurf, add the server to your config file:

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

The key is optional: without it the public tools still work. Get a key in the [dashboard](https://uptraf.com/dashboard/api?utm_source=npm&utm_medium=readme&utm_campaign=mcp).

You can also skip the install and use the hosted server over streamable HTTP at `https://uptraf.com/api/mcp`, with the `X-API-Key` header.

## Tools

| Tool | Key | What it does |
|---|---|---|
| `audit_domain` | – | Site reachability and its SimilarWeb visits, rank, channels and countries, with a suggested plan |
| `get_pricing` | – | Price tiers, countries, free-trial terms |
| `quote_campaign` | – | Price and daily plan for a volume, duration and geo split |
| `get_balance` | ✓ | Available, reserved and spent USD |
| `list_campaigns`, `get_campaign` | ✓ | Campaigns and their delivery |
| `create_campaign` | ✓ | Order a campaign; the price is reserved from the wallet |
| `update_campaign` | ✓ | Sources, keywords, referrers, AI referrers, engagement |
| `pause_campaign`, `resume_campaign`, `cancel_campaign` | ✓ | Cancelling refunds the unspent part |
| `export_campaign_csv` | ✓ | Daily stats as CSV |
| `create_topup`, `list_invoices` | ✓ | Crypto top-up link and history |

## Environment

- `UPTRAF_API_KEY`: your `ut_live_...` key (optional)
- `UPTRAF_BASE_URL`: defaults to `https://uptraf.com`

Source: [github.com/uptraf/uptraf](https://github.com/uptraf/uptraf). MIT licensed.
