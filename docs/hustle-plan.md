# Hustle Plan

A quiz driven app that matches a person to one side hustle and gives them a step by step roadmap. It is built with Expo (React Native, TypeScript) and Supabase. It is a standalone product, separate from the client work in the private repository.

## What it does

1. The person answers questions about interests, strengths, free resources, time, risk tolerance, location, age and work experience. No account is needed until they choose to save a plan.
2. Deterministic scoring narrows a catalog to a short list of hustles (`supabase/functions/recommend-hustle`).
3. One result is shown with the reasons it fits, then a roadmap of steps. Progress is stored on the device.
4. Live gig postings come from two free public job APIs, called from a server function and not from the app (`supabase/functions/live-gigs`).

## Engineering decisions worth reading

- **Matching is rules first.** The model is only meant to choose among two or three shortlisted options, server side. Today the function runs in `MOCK_LLM` mode, which returns the top rule based match. So the live recommendation is rule based, and `AGENTS.md` says so.
- **The key never ships to the device.** The Anthropic key is a server secret. The client only holds a public Supabase URL and an anon key, and the tables are protected by row level security.
- **Dependency gate before every start.** `scripts/security-gate.cjs` runs `npm audit` and refuses to start or build on a critical or high finding, or when the audit itself cannot complete.
- **Design is written down.** `PRODUCT.md` and `DESIGN.md` record who the product is for and the type, color and layout rules, so later changes follow them.
- **Known limit, found in use.** A free Supabase project pauses after about a week idle, which made every match fail until it was resumed. `AGENTS.md` records it.

## What is verified

On 2026-12-26 the two Jest suites (streak and pace logic, 23 tests) passed, and the web preview at https://hustle.digiprime.ai/ returned HTTP 200.

## What is not claimed

- No user numbers, revenue or store ratings. None are asserted here.
- The app is not claimed to be on an app store.
- The recommendation is not claimed to be AI generated while `MOCK_LLM` is on.
- The Jest tests are included but are not run by this repository's CI, because the app's dependency tree is not installed here.

## What this export leaves out

`app.json`, `eas.json`, the deployment config, lockfiles, image assets and environment files. They hold project identifiers and are not needed to read the code. The app will not build from this export alone.

## Run the tests yourself

```sh
cd apps/hustle-plan
npm install
npx jest
```
