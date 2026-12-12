# Retention analytics: find the journey that needs investigation

**Problem:** A total revenue number can hide a weak checkout journey, mixed currencies or a promotion that grows revenue while reducing contribution.

**Built:** A deterministic JavaScript analysis module with eight workflow blueprints, separate DE/US/UK markets, current/previous period comparisons and a fictional data generator. Product URLs in this export point to a reserved example domain.

**What it does:** Calculates revenue per recipient, average order value, delivered-message click/conversion rates and modeled contribution. Flags a planted checkout decline and a contribution deterioration. Discounts are not subtracted twice because revenue is already treated as net of discounts.

**Evidence:** `node --test tests/retention.test.mjs`. Inspect [the calculations](../apps/digiprime-landing/retention-core.js). Tests cover arithmetic, missing denominators, market isolation, invalid filters and planted investigation signals.

**Limits:** All published customer/performance records are synthetic. A signal is a reason to investigate, not proof of a cause. Flow blueprints are not deployed Klaviyo automations. The private dashboard, provider credentials, account IDs and customer exports are not published.
