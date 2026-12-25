# The Hustle Plan

A quiz-driven app: answer questions about your passion, strengths, free resources, leverage, location, age, work experience, risk tolerance, and time horizon — get matched to the single best side hustle for you, then get a step-by-step roadmap to execute it.

Standalone product. Self-contained under `apps/hustle-plan/` — no path dependency on the rest of this repo, own Supabase project.

## Architecture

- **App**: Expo Router (TypeScript), React Native.
- **Backend**: Supabase — Postgres (hustle catalog, roadmap content, accounts, saved plans), Auth, and one Edge Function (`recommend-hustle`) that does the matching.
- **Matching**: deterministic rule-based scoring narrows the catalog to a 2-3 hustle shortlist; a single Claude API call (server-side only, in the Edge Function) picks the winner and writes a short personalized rationale. Claude never invents a hustle or roadmap step — those are hand-authored, seeded via SQL migration.
- Full design rationale: see `AGENTS.md` in this directory.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in the Supabase project URL/anon key:
   ```bash
   cp .env.example .env
   ```
3. Start the app:
   ```bash
   npx expo start
   ```

## Backend (Supabase)

Schema and Edge Function live in `supabase/`. To apply migrations or deploy the function, use the Supabase MCP tools or the Supabase CLI against this project's project ref (not shared with any other app in this repo).

`ANTHROPIC_API_KEY` and `MOCK_LLM` are Edge Function secrets — never put the Anthropic key in `.env` or anywhere the client bundle can read it.
