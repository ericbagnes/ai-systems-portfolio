/** hustles.category -> friendly label. Category already existed in the schema; this is the
 * first place it's actually surfaced in the UI. */
export const CATEGORY_LABELS: Record<string, string> = {
  service: 'Freelance / Service',
  content: 'Content & Audience',
  ecommerce: 'E-Commerce',
  local: 'Local Service',
  digital_product: 'Digital Product',
  gig: 'Gig Work',
};

/** Roadmap phase_title -> icon. Keyed by the four recurring phase titles used consistently
 * across every seeded hustle's roadmap (see migration 0001's phase content). */
export const PHASE_ICONS: Record<string, string> = {
  Setup: '🧱',
  'First Client': '🤝',
  Systemize: '⚙️',
  Scale: '📈',
};

export function getPhaseIcon(phaseTitle: string): string {
  return PHASE_ICONS[phaseTitle] ?? '▪️';
}
