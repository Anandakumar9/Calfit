# Free-Tier Infrastructure Budget & Limits

**Target Initial Spend:** ₹0 / $0 per month (with honest limits documented)

| Service | Plan | Free Allowance | Key Limits & Risks | Mitigation in Calfit |
|---|---|---|---|---|
| **GitHub** | Free | Unlimited public/private repos | Actions minutes cap (2,000/mo on private) | Run tests locally; concise CI workflow |
| **Cloudflare Workers & Assets** | Free | Unlimited static bandwidth, 500 builds/mo, 100k Worker requests/day | `*.workers.dev` subdomain (custom `.com`/`.in` costs money); 10 ms CPU/free Worker invocation | Keep API handlers lean; cache public catalogues; live on `calfit.anandakumargutti.workers.dev` |
| **Cloudflare Workers AI** | Free | **10,000 Neurons/day** (resets 00:00 UTC) | ~300–500 short `@cf/meta/llama-3.2-3b-instruct` calls/day; fails once exhausted on Free plan | Deterministic rules handle 100% of core plans; AI only runs on explicit user request with automatic rule-based fallback |
| **Supabase** | Free | 50,000 MAU, 500 MB Postgres, 1 GB file storage | **Pauses after 7 days of inactivity**; no automatic backups; limited built-in auth emails | Paginate logs; skip photo uploads in MVP; provide 1-click user export & documented `pg_dump` |

*No paid plans, custom domains, or billing cards will be activated without explicit founder approval.*
