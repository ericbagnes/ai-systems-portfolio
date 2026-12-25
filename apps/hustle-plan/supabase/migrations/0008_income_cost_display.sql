-- Competitive research (side hustle finder apps: Grindstone, Hustlable, RichTactic) surfaced
-- one near-universal feature we were missing: realistic startup cost and income range shown
-- on the hustle itself. We already collect startup_cost_tier/income_speed_tier for scoring,
-- but never display real numbers to the user. These two columns are hand-authored, grounded
-- estimates (not generated, not guaranteed) — same content posture as the roadmap steps and
-- regional platform data.

alter table hustles
  add column startup_cost_range text,
  add column income_range text;

update hustles set startup_cost_range = '$0', income_range = '$300–800/mo → $2,000–5,000/mo'
  where slug = 'freelance-writing';
update hustles set startup_cost_range = '$0', income_range = '$400–1,000/mo → $2,500–4,500/mo'
  where slug = 'virtual-assistant';
update hustles set startup_cost_range = '$50–300', income_range = '$500–1,200/mo → $3,000–6,000/mo'
  where slug = 'bookkeeping-small-business';
update hustles set startup_cost_range = '$0–200', income_range = '$300–1,000/mo → $2,500–5,000/mo'
  where slug = 'freelance-graphic-design';
update hustles set startup_cost_range = '$0', income_range = '$0–200/mo → $500–3,000+/mo'
  where slug = 'niche-content-channel';
update hustles set startup_cost_range = '$0', income_range = '$0/mo → $300–2,000/mo'
  where slug = 'email-newsletter';
update hustles set startup_cost_range = '$0', income_range = '$200–800/mo → $2,000–6,000/mo'
  where slug = 'online-coaching';
update hustles set startup_cost_range = '$50–500', income_range = '$200–600/mo → $1,000–3,000/mo'
  where slug = 'retail-arbitrage-reselling';
update hustles set startup_cost_range = '$0–100', income_range = '$100–500/mo → $1,000–3,500/mo'
  where slug = 'print-on-demand-store';
update hustles set startup_cost_range = '$50–300', income_range = '$200–700/mo → $1,500–4,000/mo'
  where slug = 'handmade-etsy-shop';
update hustles set startup_cost_range = '$0', income_range = '$300–800/mo → $1,500–3,000/mo'
  where slug = 'pet-sitting-dog-walking';
update hustles set startup_cost_range = '$50–300', income_range = '$500–1,200/mo → $2,500–5,000/mo'
  where slug = 'home-services-cleaning-lawn';
update hustles set startup_cost_range = '$0', income_range = '$0–100/mo → $500–2,500/mo'
  where slug = 'digital-templates';
update hustles set startup_cost_range = '$0–100', income_range = '$400–1,000/mo → $2,000–4,000/mo'
  where slug = 'delivery-rideshare-stacking';

alter table hustles
  alter column startup_cost_range set not null,
  alter column income_range set not null;
