# uptraf

Official Python client for the [UpTraf API](https://uptraf.com/api/docs). Use it to audit a site's SimilarWeb visibility, quote website traffic campaigns and run them.

```bash
pip install uptraf
```

```python
from uptraf import UpTraf, UpTrafError

uptraf = UpTraf()  # reads UPTRAF_API_KEY; public calls work without it

uptraf.audit_domain("example.com")
uptraf.quote(30000, duration_days=14, countries=[{"code": "US", "weight_pct": 70}, {"code": "GB", "weight_pct": 30}])

uptraf.create_campaign("https://example.com", 30000, [{"code": "US", "weight_pct": 100}], duration_days=14)
uptraf.list_campaigns()
uptraf.balance()
```

| Method | Key |
|---|---|
| `audit_domain`, `catalog`, `quote` | not needed |
| `balance`, `list_campaigns`, `get_campaign`, `create_campaign`, `update_campaign`, `pause_campaign`, `resume_campaign`, `cancel_campaign`, `export_campaign_csv`, `create_topup`, `list_invoices` | `ut_live_...` |

Errors are raised as `UpTrafError` with `status` and `body`. Logging goes to the `uptraf` logger.

Get a key at [uptraf.com](https://uptraf.com/?utm_source=pypi&utm_medium=readme&utm_campaign=sdk-py). For AI assistants, see [`uptraf-mcp`](https://www.npmjs.com/package/uptraf-mcp). MIT licensed.
