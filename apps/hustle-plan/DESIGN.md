---
name: The Hustle Plan
description: A quiz-matched side-hustle roadmap app for people determined to make their move.
colors:
  ink-light: "#1C1917"
  ink-dark: "#F5F1EC"
  paper-light: "#FCFAF8"
  paper-dark: "#171412"
  surface-light: "#F1ECE6"
  surface-dark: "#231F1B"
  surface-selected-light: "#E7DFD6"
  surface-selected-dark: "#2C2620"
  text-secondary-light: "#726A5E"
  text-secondary-dark: "#B3A99B"
  accent: "#F0631C"
  accent-ink: "#FFFFFF"
  accent-gradient-light: "#FF8A4C"
  accent-gradient-dark: "#D8500F"
  success: "#2F9E44"
  success-soft-light: "#E6F4EA"
  success-soft-dark: "#173B22"
  category-service-light: "#2165DE"
  category-service-dark: "#6493E8"
  category-service-soft-light: "#E8EFFC"
  category-service-soft-dark: "#1A2C4A"
  category-content-light: "#AD3D9C"
  category-content-dark: "#CB6CBC"
  category-content-soft-light: "#F7EAF3"
  category-content-soft-dark: "#3A1E33"
  category-ecommerce-light: "#167961"
  category-ecommerce-dark: "#23C29C"
  category-ecommerce-soft-light: "#E1F5EE"
  category-ecommerce-soft-dark: "#12332A"
  category-local-light: "#975E17"
  category-local-dark: "#D58520"
  category-local-soft-light: "#FBEFDC"
  category-local-soft-dark: "#3D2C13"
  category-digital-product-light: "#4C4FCC"
  category-digital-product-dark: "#888ADD"
  category-digital-product-soft-light: "#ECEDFB"
  category-digital-product-soft-dark: "#24254A"
  category-gig-light: "#BB3965"
  category-gig-dark: "#D26B8D"
  category-gig-soft-light: "#FBE9EF"
  category-gig-soft-dark: "#3B1C26"
typography:
  display:
    fontFamily: "system-ui, -apple-system, 'SF Pro Display', Roboto, sans-serif"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.15
  title:
    fontFamily: "system-ui, -apple-system, 'SF Pro Display', Roboto, sans-serif"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "system-ui, -apple-system, 'SF Pro Text', Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.5
  label:
    fontFamily: "system-ui, -apple-system, 'SF Pro Text', Roboto, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    letterSpacing: "0.06em"
  data:
    fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace"
    fontSize: "15px"
    fontWeight: 600
rounded:
  chip: "999px"
  card: "16px"
  button: "16px"
spacing:
  half: "2px"
  one: "4px"
  two: "8px"
  three: "16px"
  four: "24px"
  five: "32px"
  six: "64px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.button}"
    padding: "16px 24px"
  chip-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    rounded: "{rounded.chip}"
    padding: "10px 16px"
  chip-unselected:
    backgroundColor: "{colors.surface-light}"
    textColor: "{colors.ink-light}"
    rounded: "{rounded.chip}"
    padding: "10px 16px"
---

# Design System: The Hustle Plan

## Overview

**Creative North Star: "Momentum, Played Straight"**

The product owner was offered themed visual-world directions (a field journal, airport wayfinding signage, a jet-age ticket wallet, a trade-guild rank card, a teletext reveal screen) and chose the category standard instead — a clean, confident, modern app rather than a costume. The explicit quality bar named was **Duolingo**: not its palette or mascot, but its craft — a quiz flow that feels alive, progress that visibly and satisfyingly accumulates, and a result moment that actually feels like a reveal rather than a page load.

This is an Operate-mode surface on native iOS/Android (via Expo/React Native): the visitor is completing a task — a quiz, then a tracked roadmap — not being persuaded or entertained for its own sake. HIG/Material conformance governs structure and navigation; the brand lives in tint, type weight, and motion, not in reinvented controls.

Color strategy was originally Restrained (warm neutrals plus one confident accent, nothing else). After live use, the product owner's explicit feedback was "too plain colored" — a direct reversal of that earlier call. The strategy is now **Warm neutrals, one action accent, plus a curated categorical palette**: still Operate-mode discipline (color encodes meaning — action, selection, status, or category — not decoration for its own sake), but with more of the app's own surface actually carrying color than before. The accent's job stays exactly as narrow as the One Accent Rule always specified; what expanded is the *amount of the screen* that gets to hold color at all, via the new category role and a wider (but still occasional) use of the existing Ignition Gradient as atmosphere.

The subject is ambition and momentum — someone determined, mid-grind, using stolen pockets of time to figure out their next move. The palette and motion should feel like forward motion and ignition, not corporate SaaS and not soft self-care pastel — both were explicitly avoided as the category's two ruts.

**Key Characteristics:**
- Warm, confident neutrals (never pure black/white, never cool-gray SaaS default)
- One saturated accent (a warm ignition-orange) carrying every primary action and selected state — unchanged, still the only color that means "act on this"
- Six categorical hues, one per hustle category, used only for category pills on the result and roadmap screens — real wayfinding (which kind of hustle is this), not brand expression
- The Ignition Gradient reused as a soft atmospheric glow behind hero moments (welcome screen, result reveal) and the Best Match card wash, in addition to its original splash-icon use
- A separate, distinct green reserved only for completion/progress — never doubles as the brand accent
- System type for everything except stats/scores, which get a monospace, tabular-figure treatment
- Real spring motion on selection, progress, and the result reveal — Duolingo-caliber, not decorative

## Colors

Warm off-white/near-black neutrals (never cool gray, never pure black or white), one confident action accent used boldly wherever it appears, and a curated categorical palette for hustle identity.

### Primary
- **Ignition Orange** (`#F0631C`): every primary button, selected chip, active progress fill, and the "Best Match" card border/wash on the result screen. This is the one color that means "act on this / this is the one" — it should never appear as a passive decoration.
- **Ignition Gradient** (`#FF8A4C` → `#D8500F`): a light-to-dark tonal ramp of the accent. Originally used only for the splash-screen icon; now also used as a soft, low-opacity atmospheric glow behind the welcome screen's hero title, the result screen's "This is your shot" reveal, and the Best Match card wash. Always a background wash or subtle glow at reduced opacity, never a full-strength fill on interactive controls — it's the same accent given more presence, not a second hue.

### Category
One hue per hustle category (`hustles.category`), each with a light/dark "soft" background tint and its own light-mode/dark-mode text shade (verified ≥4.5:1 against its soft background in both themes — a single shared mid-tone can't clear that bar against both a near-white and a near-black tint). Used **only** for category pills (`CategoryPill` component) on the result and roadmap screens. This is a distinct semantic role from the accent: identity/wayfinding ("which kind of hustle is this"), never action or completion, so it never competes with Ignition Orange or Success Green.
- **Freelance / Service** — blue (`#2165DE` light-mode text / `#6493E8` dark-mode text)
- **Content & Audience** — magenta (`#AD3D9C` / `#CB6CBC`)
- **E-Commerce** — teal (`#167961` / `#23C29C`)
- **Local Service** — gold (`#975E17` / `#D58520` — deliberately more yellow than Ignition Orange so it never reads as a second accent)
- **Digital Product** — indigo (`#4C4FCC` / `#888ADD`)
- **Gig Work** — rose (`#BB3965` / `#D26B8D`)

### Neutral
- **Warm Ink** (`#1C1917` light mode text / `#F5F1EC` dark mode text): all body and heading text. Warm-biased near-black/near-white, never pure `#000`/`#fff`.
- **Warm Paper** (`#FCFAF8` light / `#171412` dark): screen background.
- **Warm Surface** (`#F1ECE6` light / `#231F1B` dark): unselected chips, step cards, secondary containers.
- **Warm Surface Selected** (`#E7DFD6` light / `#2C2620` dark): pressed/active state of a surface container before the accent takes over.
- **Warm Secondary Text** (`#726A5E` light / `#B3A99B` dark): captions, taglines, timestamps, helper copy.

### Named Rules
**The One Accent Rule.** Ignition Orange marks exactly one thing per screen: the primary action or the single best option. It never appears twice competing for attention on the same screen (e.g. never both a "Best Match" badge and an unrelated button at full accent strength) — dial a secondary accent-adjacent moment down to the surface-selected neutral instead. Category colors are exempt from this rule by design — they're a different semantic axis (identity, not action) and are allowed to appear once per card as a pill, same as before.

**The Completion Is Green Rule.** Step-completion checkmarks and the roadmap progress bar use **Success Green** (`#2F9E44`), never orange. Orange means "act on this"; green means "you already did." Conflating them makes a completed roadmap look like it still needs attention.

## Typography

**Display/Body Font:** System stack (`-apple-system`/`SF Pro` on iOS, Roboto on Android) — this is a canon/Operate choice, not a placeholder: per the platform guidance, Operate surfaces are well served by workhorse system faces, and forcing a custom display face here would fight Dynamic Type and read as "ported from a website."
**Data Font:** `ui-monospace` / SF Mono — reserved specifically for numbers that should read as data: fit-score percentages, step counts ("6 of 12"), phase timeframes.

**Character:** Confident and direct, not decorative. The one typographic "brand" move is the monospace treatment on stats — it's the detail that signals this app takes its own numbers seriously.

### Hierarchy
- **Display** (700, 34px, 1.15 line-height): screen-level titles ("A few worth your time", hustle names on the result/roadmap screens).
- **Title** (700, 26px, 1.2): section-level headings within a screen.
- **Body** (500, 16px, 1.5): all reading copy — quiz questions, descriptions, rationale text.
- **Label** (700, 13px, 0.06em tracking, uppercase): eyebrows, badges ("BEST MATCH", "STEP 1 OF 7").
- **Data** (600, 15px, tabular-nums, monospace): fit-score percentages, step-completion counts, phase timeframes.

### Named Rules
**The Data Face Rule.** Any number the user is meant to track or compare (fit %, steps complete, timeframe) renders in the monospace data face with `font-variant-numeric: tabular-nums`. Prose numbers (e.g. "5-10 hrs" as a quiz answer label) stay in the body face — the data face is reserved for the app's own generated stats, not user-facing option copy.

## Layout

Single-column, generous vertical rhythm, max content width ~800px centered (unchanged from the existing `MaxContentWidth` token — still correct for a single-hand mobile reading measure). Sibling spacing via flex `gap`, not stacked margins. Screens keep a fixed footer action area below a scrolling content region, consistent across quiz, result, and roadmap screens.

## Elevation & Depth

Flat by default — no drop shadows. Depth is conveyed through the Warm Surface / Warm Paper contrast (a step card sits one tone deeper than the page background) and, on the result screen's Best Match card, through the accent border plus a soft accent-tinted wash rather than a shadow. This matches the platform's own flat-card conventions and avoids the "hand-rolled glassmorphism" the iOS guidance warns against.

## Shapes

16px corner radius on cards and buttons, 999px (full pill) on chips. Consistent across every container — no mixed radius scales.

## Components

### Buttons
- **Shape:** 16px radius, full-width in footers.
- **Primary:** Ignition Orange background, white text, 16px vertical padding.
- **Secondary:** Warm Surface background, Warm Ink text — same shape and padding as primary, so the pair reads as one family with different weight, not two different button systems.
- **Press feedback:** scale to 0.97 with a spring return (see Motion below) — every button in the app gets this, not just new ones.

### Chips (quiz option selection)
- **Unselected:** Warm Surface background, Warm Ink text.
- **Selected:** Ignition Orange background, white text — the selection itself is a spring-driven scale pop (1 → 1.06 → 1), not just a color swap.

### Cards (result options, roadmap steps)
- **Corner:** 16px.
- **Background:** Warm Surface at rest; the one "Best Match" card on the result screen gets an Ignition-Gradient-tinted wash + border instead, per the One Accent Rule.
- **Roadmap step card:** gains a leading checkbox; completing it triggers a spring checkmark draw-in plus a brief tint flash to Success Green before settling to a quieter completed state (reduced-opacity strikethrough text).

### Category pill (`CategoryPill`, result + roadmap screens)
- **Shape:** 999px pill, matching every other chip in the app.
- **Color:** soft category background, mid-tone category color as bold text (see Colors → Category above). One pill per card/screen, directly under the hustle name — pure identification, not a call to action.

### Progress bar (quiz progress, roadmap completion)
- **Track:** Warm Surface.
- **Fill:** Ignition Orange for quiz progress (you're moving toward an answer); Success Green for roadmap completion (you're moving toward done) — the two progress bars in this app are deliberately different colors because they mean different things.
- **Motion:** fill animates with a spring, not a linear tween, on every value change.

### Result "reveal" (signature moment)
When the match result arrives, hustle option cards enter with a brief staggered spring (each card offset ~60ms behind the last), and the Best Match card's accent wash fades/scales in a beat after the card itself lands — the reveal has two steps (cards arrive, then the winner is marked), not one flat render.

### Quiz field entrance
Each field group on a quiz step (e.g. "Free time per week", "What you already have") fades and slides in with a ~90ms stagger after a short base delay, so a step with several fields arrives as a sequence rather than a flat block — the same spring-entrance vocabulary as the result reveal, applied to the screen a user actually revisits seven times per quiz. Outside these two named moments, motion stays local to the control being touched.

## Do's and Don'ts

### Do:
- **Do** keep Ignition Orange to one meaning per screen (primary action / best option) — see The One Accent Rule.
- **Do** use Success Green exclusively for completion states — see The Completion Is Green Rule.
- **Do** use the monospace data face for every generated stat (scores, counts, timeframes) — see The Data Face Rule.
- **Do** give every interactive element (button, chip, step card) real spring press feedback, not just a static color change.
- **Do** respect `prefers-reduced-motion` equivalents: reduce the reveal stagger and spring overshoot to simple fades when the OS reduce-motion setting is on.

### Don't:
- **Don't** introduce a new *action* accent color — a new feature that "needs its own color" for a button, selection, or active state should reach for a neutral or Success Green before inventing a hue. The Category palette is the one deliberate exception, and it's scoped exclusively to `CategoryPill`; don't reach for a category hue anywhere else.
- **Don't** use the Ignition Gradient as a full-strength fill on an interactive control — it's an atmospheric glow/wash at reduced opacity only (hero backgrounds, card washes), never a button or chip background.
- **Don't** use drop shadows for depth; use the Warm Surface/Warm Paper tone step instead.
- **Don't** reach for a custom display typeface — this is a canon/Operate surface, system type is the correct choice, not a placeholder.
- **Don't** reinvent iOS/Android native navigation or controls in service of "brand" — expression lives in tint, type, motion, and content only.
