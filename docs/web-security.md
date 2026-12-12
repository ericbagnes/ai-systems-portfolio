# Website forms: reject bad requests before business integrations

**Problem:** A contact endpoint can be abused through hostile origins, malformed payloads, oversized streams or an unavailable rate limiter.

**Built:** [A request guard and bounded JSON reader](../apps/digiprime-landing/form-security.js). The guard handles the three supported form endpoints. It uses Cloudflare's connecting-IP header for the platform limiter and returns an unavailable response when the limiter cannot be used.

**Evidence:** `node --test tests/form-security.test.mjs`. Tests exercise foreign origins, wrong content types, missing IP/limiter, limiter rejection/failure, malformed JSON and oversized bodies without relying on Content-Length.

**Limits:** This module does not implement authentication or the downstream CRM. Cloudflare must supply trusted headers in a deployed environment. The tests run directly against the published excerpt without touching a production service.
