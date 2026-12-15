# Installing the UpTraf MCP server

The server is the npm package `uptraf-mcp` and runs over stdio with Node.js 18 or newer. Nothing needs to be cloned or built.

Add it to the MCP settings:

```json
{
  "mcpServers": {
    "uptraf": {
      "command": "npx",
      "args": ["-y", "uptraf-mcp"],
      "env": { "UPTRAF_API_KEY": "" }
    }
  }
}
```

`UPTRAF_API_KEY` is optional. Without it the public tools work: `audit_domain`, `get_pricing` and `quote_campaign`. Campaign, balance and invoice tools need a key from https://uptraf.com/dashboard/api (keys start with `ut_live_`). Ask the user for the key; do not invent one.

Check the setup by calling `get_pricing`: it returns the price tiers.
