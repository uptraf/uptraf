/**
 * Official JavaScript / TypeScript client for the UpTraf API (https://uptraf.com).
 * Zero dependencies: uses the global fetch of Node 18+, Deno, Bun and browsers.
 */

export const DEFAULT_BASE_URL = "https://uptraf.com";

export interface CountryWeight {
  /** ISO 3166-1 alpha-2 code, e.g. "US". */
  code: string;
  /** Share of visits for this country, percent. Shares should add up to 100. */
  weight_pct: number;
}

export interface TrafficSources {
  direct?: number;
  organic_search?: number;
  paid_search?: number;
  social?: number;
  referral?: number;
  ai?: number;
}

export interface QuoteRequest {
  total_visits: number;
  duration_days?: number;
  desktop_share_pct?: number;
  countries?: CountryWeight[];
}

export interface CampaignCreateRequest {
  target_url: string;
  total_visits: number;
  countries: CountryWeight[];
  name?: string;
  duration_days?: number;
  desktop_share_pct?: number;
  pace_mode?: "activation_surge" | "smooth_nhpp";
  sources?: TrafficSources;
  keywords?: string[];
  referrals?: string[];
  social_networks?: string[];
  ai_assistants?: string[];
  target_pages?: string[];
  bounce_rate_pct?: number;
  pages_per_visit?: number;
  avg_duration_sec?: number;
  seo_tools_layer?: boolean;
}

export interface CampaignUpdateRequest {
  name?: string;
  sources?: TrafficSources;
  keywords?: string[];
  referrals?: string[];
  social_networks?: string[];
  ai_assistants?: string[];
  target_pages?: string[];
  bounce_rate_pct?: number;
  pages_per_visit?: number;
  avg_duration_sec?: number;
}

export interface TopupRequest {
  amount_usd: number;
  payment_method?: string;
}

export type Json = Record<string, unknown>;

export class UpTrafError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: unknown,
  ) {
    super(message);
    this.name = "UpTrafError";
  }
}

export interface UpTrafOptions {
  /** Secret key from the dashboard (ut_live_...). Falls back to the UPTRAF_API_KEY env variable. */
  apiKey?: string;
  /** Falls back to the UPTRAF_BASE_URL env variable, then https://uptraf.com. */
  baseUrl?: string;
  /** Request timeout in milliseconds. Default 30 000. */
  timeoutMs?: number;
  fetch?: typeof fetch;
}

const env = (name: string): string | undefined =>
  typeof process !== "undefined" ? process.env?.[name] : undefined;

export class UpTraf {
  readonly apiKey?: string;
  readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: UpTrafOptions = {}) {
    this.apiKey = options.apiKey ?? env("UPTRAF_API_KEY") ?? undefined;
    this.baseUrl = (options.baseUrl ?? env("UPTRAF_BASE_URL") ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeoutMs = options.timeoutMs ?? 30_000;
    this.fetchImpl = options.fetch ?? globalThis.fetch.bind(globalThis);
  }

  /** Raw request. `auth` sends the X-API-Key header and fails early when no key is set. */
  async request<T = Json>(
    method: string,
    path: string,
    { body, auth = true, headers = {}, raw = false }: { body?: unknown; auth?: boolean; headers?: Record<string, string>; raw?: boolean } = {},
  ): Promise<T> {
    const h: Record<string, string> = { Accept: raw ? "text/csv" : "application/json", ...headers };
    if (auth) {
      if (!this.apiKey) {
        throw new UpTrafError(
          "This call needs an API key: create one at https://uptraf.com/dashboard and pass apiKey or set UPTRAF_API_KEY.",
          401,
          null,
        );
      }
      h["X-API-Key"] = this.apiKey;
    }
    if (body !== undefined) h["Content-Type"] = "application/json";
    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method,
      headers: h,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    const text = await res.text();
    if (!res.ok) {
      let parsed: unknown = text;
      try {
        parsed = JSON.parse(text);
      } catch {
        /* plain-text error */
      }
      const detail = (parsed as { detail?: unknown })?.detail;
      const msg = typeof detail === "string" ? detail : detail ? JSON.stringify(detail) : text || res.statusText;
      throw new UpTrafError(`UpTraf API ${res.status}: ${msg}`, res.status, parsed);
    }
    if (raw) return text as T;
    return (text ? JSON.parse(text) : {}) as T;
  }

  // Public, no key needed

  /** Site check: reachability and the site's current SimilarWeb figures, with a suggested plan. */
  auditDomain(domain: string): Promise<Json> {
    return this.request("POST", "/api/public/audit-domain", { body: { domain }, auth: false });
  }

  /** Price tiers, countries and the free-trial terms. */
  catalog(): Promise<Json> {
    return this.request("GET", "/api/public/catalog", { auth: false });
  }

  /** Price and daily plan for an order. Uses your account's discount when a key is set. */
  quote(req: QuoteRequest): Promise<Json> {
    return this.apiKey
      ? this.request("POST", "/api/v1/quote", { body: req })
      : this.request("POST", "/api/public/quote", { body: req, auth: false });
  }

  // Account, key needed

  balance(): Promise<Json> {
    return this.request("GET", "/api/v1/balance");
  }

  readonly campaigns = {
    list: (): Promise<Json> => this.request("GET", "/api/v1/campaigns"),
    get: (id: string): Promise<Json> => this.request("GET", `/api/v1/campaigns/${encodeURIComponent(id)}`),
    /** Creates a paid campaign and reserves its price from the wallet. */
    create: (req: CampaignCreateRequest): Promise<Json> => this.request("POST", "/api/v1/campaigns", { body: req }),
    update: (id: string, req: CampaignUpdateRequest): Promise<Json> =>
      this.request("PATCH", `/api/v1/campaigns/${encodeURIComponent(id)}`, { body: req }),
    pause: (id: string): Promise<Json> => this.request("POST", `/api/v1/campaigns/${encodeURIComponent(id)}/pause`),
    resume: (id: string): Promise<Json> => this.request("POST", `/api/v1/campaigns/${encodeURIComponent(id)}/resume`),
    /** Stops the campaign and returns the unspent part of its price to the wallet. */
    cancel: (id: string): Promise<Json> => this.request("POST", `/api/v1/campaigns/${encodeURIComponent(id)}/cancel`),
    /** Daily delivery stats as CSV text. */
    exportCsv: (id: string): Promise<string> =>
      this.request<string>("GET", `/api/v1/campaigns/${encodeURIComponent(id)}/export.csv`, { raw: true }),
  };

  readonly wallet = {
    /** Creates a crypto top-up invoice; returns a payment link. */
    topup: (req: TopupRequest, idempotencyKey?: string): Promise<Json> =>
      this.request("POST", "/api/v1/wallet/topup", {
        body: req,
        headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {},
      }),
    invoices: (): Promise<Json> => this.request("GET", "/api/v1/wallet/invoices"),
  };
}

export default UpTraf;
