# Product

<!-- impeccable:product-schema 1 -->

## Platform

ios

(Shared design language across iOS and Android via Expo/React Native — confirmed with the product owner, not per-OS adaptive. A web build also exists for development/testing but is not a primary target.)

## Users

People who are determined and ambitious, actively looking for a side hustle to build real income and momentum — described by the product owner as someone "willing to do everything," "waiting for their chance," looking for where to "make a push and go to the next level." They arrive without a clear direction and need one concrete, personalized starting point rather than an overwhelming list of generic hustle ideas.

## Product Purpose

The Hustle Plan matches a user to the single best side-hustle for their real circumstances — passion, strengths, available time/money, existing leverage (network, assets, audience), location, age, work experience, risk tolerance, and how fast they need income — then hands them a concrete, phase-by-phase roadmap to execute it, with progress they can track as they go.

## Positioning

Most "find your side hustle" content is a generic listicle or a single forced quiz result. The Hustle Plan's mechanism is a hybrid engine: deterministic, explainable rule-based scoring narrows a curated hustle catalog to a real shortlist, then a single LLM call picks the best of that shortlist and explains why in the user's own terms — so the user sees a few real options with a stated reason, not one black-box answer. Matches are further tailored to what's actually trending as a hustle in the user's own country via a hand-curated regional dataset, not a generic global list.

## Operating Context

A user opens the app cold (no account required), takes a ~7-step quiz, sees 2-3 matched hustle options with one flagged as the best fit and why, picks one, and gets a full phase-by-phase roadmap (Setup / First Client-Sale / Systemize / Scale) they can check off step by step. Progress is tracked on-device. Saving a plan to an account and retaking the quiz are planned but not yet built.

## Capabilities and Constraints

- Standalone product/brand — not tied to DigiPrime or Digitize Services branding or client data.
- Backend: Supabase (Postgres + Edge Functions), own project, isolated from any client data.
- Free to use. First monetization mechanic shipped: one rewarded-video ad watch unlocks a matched hustle's full roadmap (the result screen — matches plus why — stays free). Not yet in production: needs a real AdMob account (still running Google's public test IDs) and an ATT/UMP consent flow before any store submission. Longer phased plan beyond this: affiliate links in roadmap steps, freemium depth tier, B2B/sponsored placement once usage data exists.
- No account system yet — quiz and results are anonymous; roadmap progress persists locally on-device (AsyncStorage), not synced to an account.
- Hustle catalog (14 hustles) and regional trend data (6 countries: US, PH, GB, CA, AU, IN) are hand-curated content, not AI-generated — the LLM only selects from and explains the existing catalog, never invents a hustle or roadmap step.
- Built with Expo Router / React Native, deployed to iOS and Android (a web build exists for development/testing).

## Brand Commitments

Name: "The Hustle Plan." App icon/logo: a bold "H" monogram — two thick vertical strokes joined by a diagonal, upward-tilted crossbar (reads as forward motion, not a static letterform), filled with the Ignition Gradient on a Warm Ink plate. Source markup lives in `scripts/icon-mark.html` (one `<svg>` per output asset); regenerate by serving that file locally and re-screenshotting each element (`sharp`'s native binary was unreliable in this environment, so this replaced a planned Node rasterization script) rather than hand-editing the PNGs if the mark ever changes.

Visual direction: the product owner was offered rolled/challenger visual-world directions (Field Journal, Airport Wayfinding, Jet-Age Ticket Wallet, Union Hall Rank Card, Teletext Reveal) across two rounds and chose the category standard played straight instead — a clean, confident, modern app rather than a themed material world. Quality bar named explicitly: **Duolingo** (its onboarding/quiz-flow polish, progress feedback, and motion craft — not its literal palette, mascot, or brand marks). Future visual work on this app should match that standard, not propose a themed world, unless the product owner asks to revisit it.

## Evidence on Hand

Real, hand-authored content exists and should be treated as real product content, not placeholder: 14 hustles across 6 categories (freelance/service, content/audience, e-commerce, local service, digital products, gig/arbitrage), each with a full 4-phase roadmap; regional trend weightings for 6 countries. No user testimonials, reviews, or usage data exist yet — do not fabricate any.

## Product Principles

1. Show real options with real reasons, never a single unexplained forced answer.
2. Content is curated and trustworthy, not AI-generated filler — the design should read as considered, not templated.
3. Momentum and forward motion are the emotional core — the product exists for someone determined and in-progress, not someone browsing casually.
4. Free and frictionless to start — no account wall before a user sees real value.
5. One shared design language across iOS and Android; native affordances (safe areas, gestures) respected without forking the visual identity per OS.

## Accessibility & Inclusion

No specific accessibility requirement has been established yet.
