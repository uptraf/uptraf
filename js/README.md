# uptraf

Official JavaScript / TypeScript client for the [UpTraf API](https://uptraf.com/api/docs). Use it to audit a site's SimilarWeb visibility, quote website traffic campaigns and run them. It has zero dependencies and runs on Node 18+, Bun, Deno and in browsers.

```bash
npm i uptraf
```

```ts
import { UpTraf } from "uptraf";

const uptraf = new UpTraf({ apiKey: process.env.UPTRAF_API_KEY }); // key is optional for public calls

await uptraf.auditDomain("example.com");
await uptraf.quote({ total_visits: 30000, duration_days: 14, countries: [{ code: "US", weight_pct: 70 }, { code: "GB", weight_pct: 30 }] });

await uptraf.campaigns.create({
  target_url: "https://example.com",
  total_visits: 30000,
  duration_days: 14,
  countries: [{ code: "US", weight_pct: 100 }],
});
await uptraf.campaigns.list();
await uptraf.balance();
```

Errors are thrown as `UpTrafError` with `status` and `body`.

| Method | Key |
|---|---|
| `auditDomain`, `catalog`, `quote` | not needed |
| `balance`, `campaigns.list / get / create / update / pause / resume / cancel / exportCsv`, `wallet.topup / invoices` | `ut_live_...` |

Get a key at [uptraf.com](https://uptraf.com/?utm_source=npm&utm_medium=readme&utm_campaign=sdk-js). For AI assistants, see [`uptraf-mcp`](https://www.npmjs.com/package/uptraf-mcp). MIT licensed.
