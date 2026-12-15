#!/usr/bin/env node
/**
 * UpTraf MCP server: lets AI assistants check a site's SimilarWeb visibility,
 * price a traffic campaign and run campaigns on an UpTraf account.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { UpTraf, UpTrafError } from "uptraf";

const VERSION = "0.1.0";
const client = new UpTraf();
const server = new McpServer({ name: "uptraf", version: VERSION });

const log = (msg: string) => process.stderr.write(`[uptraf-mcp] ${msg}\n`);

type Result = { content: { type: "text"; text: string }[]; isError?: boolean };

async function run(tool: string, fn: () => Promise<unknown>): Promise<Result> {
  try {
    const data = await fn();
    log(`${tool}: ok`);
    return { content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] };
  } catch (e) {
    const msg = e instanceof UpTrafError ? e.message : `Unexpected error: ${(e as Error).message}`;
    log(`${tool}: ${msg}`);
    return { content: [{ type: "text", text: msg }], isError: true };
  }
}

const countries = z
  .array(
    z.object({
      code: z.string().length(2).describe("ISO 3166-1 alpha-2 country code, e.g. US"),
      weight_pct: z.number().min(0).max(100).describe("Share of visits for this country, percent"),
    }),
  )
  .describe("Geo split; shares add up to 100");

const campaignId = { campaign_id: z.string().describe("Campaign public id, as list_campaigns returns it") };

const settings = {
  keywords: z.array(z.string()).optional().describe("Search phrases visitors arrive with (organic search share)"),
  referrals: z.array(z.string()).optional().describe("Referring sites, e.g. news.ycombinator.com"),
  social_networks: z.array(z.string()).optional().describe("Social sources, e.g. youtube, reddit, facebook"),
  ai_assistants: z.array(z.string()).optional().describe("AI referrers, e.g. chatgpt.com, perplexity.ai, claude.ai"),
  target_pages: z.array(z.string()).optional().describe("Landing pages on the site; default is the target URL"),
  bounce_rate_pct: z.number().min(10).max(85).optional(),
  pages_per_visit: z.number().min(1.1).max(8).optional(),
  avg_duration_sec: z.number().int().min(25).max(600).optional(),
};

// Public tools: work without a key

server.registerTool(
  "audit_domain",
  {
    title: "Audit a domain",
    description:
      "Check a website: is it reachable, is it shown on SimilarWeb, its monthly visits, rank, bounce rate, " +
      "traffic channels and top countries, plus a suggested UpTraf plan. No API key needed.",
    inputSchema: { domain: z.string().describe("Domain or URL, e.g. example.com") },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  ({ domain }) => run("audit_domain", () => client.auditDomain(domain)),
);

server.registerTool(
  "get_pricing",
  {
    title: "Pricing and countries",
    description: "UpTraf price tiers (CPM per 1,000 visits), supported countries and the free-trial terms. No API key needed.",
    annotations: { readOnlyHint: true },
  },
  () => run("get_pricing", () => client.catalog()),
);

server.registerTool(
  "quote_campaign",
  {
    title: "Quote a campaign",
    description:
      "Price and daily delivery plan for a traffic campaign before ordering. Includes validation of the geo split " +
      "and minimum visits per country. Works without a key; with a key the account discount applies.",
    inputSchema: {
      total_visits: z.number().int().min(1000).max(20_000_000),
      duration_days: z.number().int().min(2).max(90).default(14),
      desktop_share_pct: z.number().int().min(0).max(100).default(100).describe("Desktop share; the rest is mobile"),
      countries: countries.default([{ code: "US", weight_pct: 100 }]),
    },
    annotations: { readOnlyHint: true },
  },
  (args) => run("quote_campaign", () => client.quote(args)),
);

// Account tools: need UPTRAF_API_KEY

server.registerTool(
  "get_balance",
  {
    title: "Wallet balance",
    description: "Available, reserved and spent USD on the UpTraf wallet, plus tier and discount. Needs UPTRAF_API_KEY.",
    annotations: { readOnlyHint: true },
  },
  () => run("get_balance", () => client.balance()),
);

server.registerTool(
  "list_campaigns",
  {
    title: "List campaigns",
    description: "All campaigns on the account with status and delivery progress. Needs UPTRAF_API_KEY.",
    annotations: { readOnlyHint: true },
  },
  () => run("list_campaigns", () => client.campaigns.list()),
);

server.registerTool(
  "get_campaign",
  {
    title: "Campaign details",
    description: "One campaign: settings, delivered visits by day and country, spend. Needs UPTRAF_API_KEY.",
    inputSchema: campaignId,
    annotations: { readOnlyHint: true },
  },
  ({ campaign_id }) => run("get_campaign", () => client.campaigns.get(campaign_id)),
);

server.registerTool(
  "create_campaign",
  {
    title: "Create a campaign",
    description:
      "Order a paid traffic campaign. The price is reserved from the wallet at once, so quote it first and confirm " +
      "the total with the user. Needs UPTRAF_API_KEY.",
    inputSchema: {
      target_url: z.string().describe("Site or page to send visits to"),
      total_visits: z.number().int().min(1000).max(20_000_000),
      duration_days: z.number().int().min(3).max(90).default(30),
      countries,
      name: z.string().max(160).optional(),
      desktop_share_pct: z.number().int().min(0).max(100).default(100),
      pace_mode: z
        .enum(["activation_surge", "smooth_nhpp"])
        .default("activation_surge")
        .describe("activation_surge front-loads the first days; smooth_nhpp spreads visits evenly"),
      sources: z
        .object({
          direct: z.number().optional(),
          organic_search: z.number().optional(),
          paid_search: z.number().optional(),
          social: z.number().optional(),
          referral: z.number().optional(),
          ai: z.number().optional(),
        })
        .optional()
        .describe("Traffic channel mix, percent"),
      ...settings,
    },
    annotations: { destructiveHint: false, idempotentHint: false, openWorldHint: true },
  },
  (args) => run("create_campaign", () => client.campaigns.create(args)),
);

server.registerTool(
  "update_campaign",
  {
    title: "Update campaign settings",
    description: "Change a running campaign's name, sources, keywords, referrers or engagement. Volume and price stay. Needs UPTRAF_API_KEY.",
    inputSchema: { ...campaignId, name: z.string().max(160).optional(), ...settings },
    annotations: { idempotentHint: true },
  },
  ({ campaign_id, ...req }) => run("update_campaign", () => client.campaigns.update(campaign_id, req)),
);

for (const [name, title, description, fn] of [
  ["pause_campaign", "Pause a campaign", "Pause delivery; the reserve stays.", (id: string) => client.campaigns.pause(id)],
  ["resume_campaign", "Resume a campaign", "Resume a paused campaign.", (id: string) => client.campaigns.resume(id)],
  [
    "cancel_campaign",
    "Cancel a campaign",
    "Stop a campaign for good and return the unspent part of its price to the wallet. Confirm with the user first.",
    (id: string) => client.campaigns.cancel(id),
  ],
] as const) {
  server.registerTool(
    name,
    {
      title,
      description: `${description} Needs UPTRAF_API_KEY.`,
      inputSchema: campaignId,
      annotations: { destructiveHint: name === "cancel_campaign", idempotentHint: true },
    },
    ({ campaign_id }) => run(name, () => fn(campaign_id)),
  );
}

server.registerTool(
  "export_campaign_csv",
  {
    title: "Export campaign stats",
    description: "Daily delivery stats of a campaign as CSV. Needs UPTRAF_API_KEY.",
    inputSchema: campaignId,
    annotations: { readOnlyHint: true },
  },
  ({ campaign_id }) => run("export_campaign_csv", () => client.campaigns.exportCsv(campaign_id)),
);

server.registerTool(
  "create_topup",
  {
    title: "Top up the wallet",
    description: "Create a crypto (USDT) top-up invoice and return its payment link for the user to pay. Needs UPTRAF_API_KEY.",
    inputSchema: { amount_usd: z.number().min(6).max(100_000) },
    annotations: { idempotentHint: false },
  },
  ({ amount_usd }) => run("create_topup", () => client.wallet.topup({ amount_usd })),
);

server.registerTool(
  "list_invoices",
  {
    title: "Top-up history",
    description: "Wallet top-up invoices and their status. Needs UPTRAF_API_KEY.",
    annotations: { readOnlyHint: true },
  },
  () => run("list_invoices", () => client.wallet.invoices()),
);

async function main() {
  await server.connect(new StdioServerTransport());
  log(`v${VERSION} ready, base ${client.baseUrl}, key ${client.apiKey ? "set" : "not set (public tools only)"}`);
}

main().catch((e) => {
  log(`fatal: ${(e as Error).stack ?? e}`);
  process.exit(1);
});
