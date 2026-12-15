"""Official Python client for the UpTraf API (https://uptraf.com)."""

from __future__ import annotations

import logging
import os
from typing import Any, Dict, List, Optional
from urllib.parse import quote as _q

import httpx

__all__ = ["UpTraf", "UpTrafError", "DEFAULT_BASE_URL"]
__version__ = "0.1.0"

DEFAULT_BASE_URL = "https://uptraf.com"
logger = logging.getLogger("uptraf")


class UpTrafError(Exception):
    def __init__(self, message: str, status: int, body: Any = None) -> None:
        super().__init__(message)
        self.status = status
        self.body = body


class UpTraf:
    """
    client = UpTraf(api_key="ut_live_...")   # or set UPTRAF_API_KEY
    client.audit_domain("example.com")       # public, no key needed
    client.quote(total_visits=30000, duration_days=14, countries=[{"code": "US", "weight_pct": 100}])
    """

    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        timeout: float = 30.0,
        http_client: Optional[httpx.Client] = None,
    ) -> None:
        self.api_key = api_key or os.environ.get("UPTRAF_API_KEY") or None
        self.base_url = (base_url or os.environ.get("UPTRAF_BASE_URL") or DEFAULT_BASE_URL).rstrip("/")
        self._http = http_client or httpx.Client(timeout=timeout, headers={"User-Agent": f"uptraf-python/{__version__}"})

    def close(self) -> None:
        self._http.close()

    def __enter__(self) -> "UpTraf":
        return self

    def __exit__(self, *exc: Any) -> None:
        self.close()

    def request(
        self,
        method: str,
        path: str,
        json: Any = None,
        auth: bool = True,
        headers: Optional[Dict[str, str]] = None,
        raw: bool = False,
    ) -> Any:
        h = {"Accept": "text/csv" if raw else "application/json", **(headers or {})}
        if auth:
            if not self.api_key:
                raise UpTrafError(
                    "This call needs an API key: create one at https://uptraf.com/dashboard "
                    "and pass api_key or set UPTRAF_API_KEY.",
                    401,
                )
            h["X-API-Key"] = self.api_key
        logger.debug("%s %s", method, path)
        resp = self._http.request(method, f"{self.base_url}{path}", json=json, headers=h)
        if resp.is_error:
            try:
                body: Any = resp.json()
            except ValueError:
                body = resp.text
            detail = body.get("detail") if isinstance(body, dict) else None
            msg = detail if isinstance(detail, str) else (str(detail) if detail else resp.text or resp.reason_phrase)
            logger.warning("%s %s failed: %s %s", method, path, resp.status_code, msg)
            raise UpTrafError(f"UpTraf API {resp.status_code}: {msg}", resp.status_code, body)
        if raw:
            return resp.text
        return resp.json() if resp.content else {}

    # Public, no key needed

    def audit_domain(self, domain: str) -> Dict[str, Any]:
        """Reachability and current SimilarWeb figures of a site, with a suggested plan."""
        return self.request("POST", "/api/public/audit-domain", json={"domain": domain}, auth=False)

    def catalog(self) -> Dict[str, Any]:
        """Price tiers, countries and free-trial terms."""
        return self.request("GET", "/api/public/catalog", auth=False)

    def quote(
        self,
        total_visits: int,
        duration_days: int = 14,
        desktop_share_pct: int = 100,
        countries: Optional[List[Dict[str, Any]]] = None,
    ) -> Dict[str, Any]:
        """Price and daily plan of an order; with a key the account discount applies."""
        body = {
            "total_visits": total_visits,
            "duration_days": duration_days,
            "desktop_share_pct": desktop_share_pct,
            "countries": countries or [{"code": "US", "weight_pct": 100}],
        }
        if self.api_key:
            return self.request("POST", "/api/v1/quote", json=body)
        return self.request("POST", "/api/public/quote", json=body, auth=False)

    # Account, key needed

    def balance(self) -> Dict[str, Any]:
        return self.request("GET", "/api/v1/balance")

    def list_campaigns(self) -> Dict[str, Any]:
        return self.request("GET", "/api/v1/campaigns")

    def get_campaign(self, campaign_id: str) -> Dict[str, Any]:
        return self.request("GET", f"/api/v1/campaigns/{_q(campaign_id, safe='')}")

    def create_campaign(
        self, target_url: str, total_visits: int, countries: List[Dict[str, Any]], **settings: Any
    ) -> Dict[str, Any]:
        """Creates a paid campaign and reserves its price from the wallet.

        settings: name, duration_days, desktop_share_pct, pace_mode, sources, keywords, referrals,
        social_networks, ai_assistants, target_pages, bounce_rate_pct, pages_per_visit, avg_duration_sec.
        """
        body = {"target_url": target_url, "total_visits": total_visits, "countries": countries, **settings}
        return self.request("POST", "/api/v1/campaigns", json=body)

    def update_campaign(self, campaign_id: str, **settings: Any) -> Dict[str, Any]:
        return self.request("PATCH", f"/api/v1/campaigns/{_q(campaign_id, safe='')}", json=settings)

    def pause_campaign(self, campaign_id: str) -> Dict[str, Any]:
        return self.request("POST", f"/api/v1/campaigns/{_q(campaign_id, safe='')}/pause")

    def resume_campaign(self, campaign_id: str) -> Dict[str, Any]:
        return self.request("POST", f"/api/v1/campaigns/{_q(campaign_id, safe='')}/resume")

    def cancel_campaign(self, campaign_id: str) -> Dict[str, Any]:
        """Stops the campaign and returns the unspent part of its price to the wallet."""
        return self.request("POST", f"/api/v1/campaigns/{_q(campaign_id, safe='')}/cancel")

    def export_campaign_csv(self, campaign_id: str) -> str:
        return self.request("GET", f"/api/v1/campaigns/{_q(campaign_id, safe='')}/export.csv", raw=True)

    def create_topup(
        self, amount_usd: float, payment_method: str = "usdt_trc20", idempotency_key: Optional[str] = None
    ) -> Dict[str, Any]:
        """Creates a crypto top-up invoice; returns a payment link."""
        headers = {"Idempotency-Key": idempotency_key} if idempotency_key else None
        return self.request(
            "POST", "/api/v1/wallet/topup", json={"amount_usd": amount_usd, "payment_method": payment_method}, headers=headers
        )

    def list_invoices(self) -> Dict[str, Any]:
        return self.request("GET", "/api/v1/wallet/invoices")
