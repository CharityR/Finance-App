# December 2026 launch gate
Target: restricted live pilot by 29 December, conditional on provider approval, security and regulatory readiness. Existing fictional-data beta remains available.
## P0
- Mono Connect sandbox: obtain test key, configure server-side MONO_SANDBOX_SECRET_KEY and MONO_WEBHOOK_SECRET; use hosted consent link. No payment scopes.
- Implement authenticated connection registry with ownership, expiring references, webhook verification/replay safety, consent expiry and revocation. Never store bank passwords or log provider payloads.
- Map NGN amounts in minor units; reconcile balances without double-counting transaction effects. Deduplicate by provider account and transaction ID; classify internal transfers and ambiguous entries separately. Test pagination and interrupted sync.
- Add a single Connect bank action, last-sync status, reconnect/disconnect. Keep CSV fallback; no alert ingestion.
- Verify active consent, tenant isolation, data access/deletion policies and provider/regulatory obligations with qualified review. Do not enable real financial data until complete.
- End-to-end sandbox checks, auth regression checks, mobile QA, failure/reconnect tests; then limited live pilot after approval.
## Not launch blockers
Receipt OCR, retirement projections, new analytics screens, additional market features.
## Status
Existing beta deployed. Sandbox adapter implemented but not wired to routes or DB; no provider credentials configured. No live bank access. 
Provider guide: https://docs.mono.co/docs/financial-data/connect-link
