-- Regional trend tailoring for The Hustle Plan. Hand-curated (not live-searched) per the
-- product decision in the plan — trend_weight values below are a starting point authored
-- from general knowledge of each market, meant to be refined with real research over time.
-- Unseeded (country, hustle) pairs default to a neutral 0.5 fit in the scoring engine, so
-- missing coverage never penalizes a hustle — it just doesn't get a regional boost.

create table regional_trends (
  id uuid primary key default gen_random_uuid(),
  country_code text not null,        -- ISO 3166-1 alpha-2, e.g. 'US', 'PH'
  hustle_id uuid not null references hustles(id) on delete cascade,
  trend_weight smallint not null check (trend_weight between 0 and 100),
  note text,
  updated_at timestamptz not null default now(),
  unique (country_code, hustle_id)
);

alter table regional_trends enable row level security;

create policy "regional trends are publicly readable" on regional_trends
  for select using (true);

-- ============================================================================
-- Seed: US, PH, GB, CA, AU, IN across all 14 hustles
-- ============================================================================

insert into regional_trends (country_code, hustle_id, trend_weight, note)
select 'US', id, w, n from hustles join (values
  ('freelance-writing', 70, 'Steady demand, saturated but stable freelance market'),
  ('virtual-assistant', 60, 'Common but not standout relative to other US hustles'),
  ('bookkeeping-small-business', 65, 'Consistent small-business demand'),
  ('freelance-graphic-design', 68, 'Strong brand/marketing spend supports steady demand'),
  ('niche-content-channel', 85, 'Creator economy is the standout growth category in the US'),
  ('email-newsletter', 72, 'Newsletter monetization (sponsorships) is well established'),
  ('online-coaching', 78, 'Coaching/creator-led education is a strong growth category'),
  ('retail-arbitrage-reselling', 55, 'Mature but crowded resale market'),
  ('print-on-demand-store', 62, 'Steady, well-tooled ecosystem (Etsy, Shopify apps)'),
  ('handmade-etsy-shop', 58, 'Solid but not a standout vs. UK/Australia craft culture'),
  ('pet-sitting-dog-walking', 65, 'Consistent suburban/urban demand'),
  ('home-services-cleaning-lawn', 60, 'Reliable local demand, moderate competition'),
  ('digital-templates', 75, 'Notion/template economy is genuinely trending'),
  ('delivery-rideshare-stacking', 80, 'High volume, mature multi-app stacking culture')
) as t(slug, w, n) on hustles.slug = t.slug;

insert into regional_trends (country_code, hustle_id, trend_weight, note)
select 'PH', id, w, n from hustles join (values
  ('freelance-writing', 88, 'Philippines is a major global hub for English-language freelance writing'),
  ('virtual-assistant', 92, 'One of the largest VA/BPO talent markets in the world'),
  ('bookkeeping-small-business', 80, 'Strong remote bookkeeping/accounting outsourcing demand'),
  ('freelance-graphic-design', 75, 'Large remote creative-services talent pool'),
  ('niche-content-channel', 65, 'Growing but less monetizable locally than remote services'),
  ('email-newsletter', 45, 'Smaller local sponsorship market'),
  ('online-coaching', 55, 'Emerging, not yet mainstream'),
  ('retail-arbitrage-reselling', 50, 'Common informally, less structured as a hustle'),
  ('print-on-demand-store', 40, 'Logistics/shipping costs limit local viability'),
  ('handmade-etsy-shop', 42, 'Smaller crafts-export market than UK/US'),
  ('pet-sitting-dog-walking', 35, 'Less common as a paid local service'),
  ('home-services-cleaning-lawn', 45, 'Common but often informal/low-rate'),
  ('digital-templates', 60, 'Growing digital-product awareness among remote workers'),
  ('delivery-rideshare-stacking', 70, 'Strong app-based delivery gig growth in metro areas')
) as t(slug, w, n) on hustles.slug = t.slug;

insert into regional_trends (country_code, hustle_id, trend_weight, note)
select 'GB', id, w, n from hustles join (values
  ('freelance-writing', 65, 'Stable freelance market'),
  ('virtual-assistant', 58, 'Steady but not standout'),
  ('bookkeeping-small-business', 62, 'Consistent small-business demand'),
  ('freelance-graphic-design', 64, 'Solid design services market'),
  ('niche-content-channel', 75, 'Strong creator economy growth'),
  ('email-newsletter', 68, 'Well-established newsletter/Substack culture'),
  ('online-coaching', 66, 'Growing steadily'),
  ('retail-arbitrage-reselling', 60, 'Active resale culture (Vinted, Depop)'),
  ('print-on-demand-store', 58, 'Solid ecosystem, moderate competition'),
  ('handmade-etsy-shop', 78, 'UK has a genuinely strong handmade/craft market'),
  ('pet-sitting-dog-walking', 70, 'High pet ownership, strong demand'),
  ('home-services-cleaning-lawn', 55, 'Steady demand, dense competition in cities'),
  ('digital-templates', 62, 'Growing digital-product awareness'),
  ('delivery-rideshare-stacking', 68, 'Mature but regulated gig delivery market')
) as t(slug, w, n) on hustles.slug = t.slug;

insert into regional_trends (country_code, hustle_id, trend_weight, note)
select 'CA', id, w, n from hustles join (values
  ('freelance-writing', 62, 'Stable, similar profile to the US market'),
  ('virtual-assistant', 60, 'Steady demand'),
  ('bookkeeping-small-business', 63, 'Consistent small-business demand'),
  ('freelance-graphic-design', 60, 'Solid but competitive'),
  ('niche-content-channel', 70, 'Growing creator economy'),
  ('email-newsletter', 60, 'Steady niche newsletter growth'),
  ('online-coaching', 65, 'Growing steadily'),
  ('retail-arbitrage-reselling', 52, 'Moderate, smaller market than the US'),
  ('print-on-demand-store', 55, 'Solid, moderate competition'),
  ('handmade-etsy-shop', 65, 'Healthy craft/maker culture'),
  ('pet-sitting-dog-walking', 68, 'Strong suburban demand'),
  ('home-services-cleaning-lawn', 70, 'Large suburban/rural geography drives seasonal demand'),
  ('digital-templates', 60, 'Growing steadily'),
  ('delivery-rideshare-stacking', 65, 'Solid urban gig delivery demand')
) as t(slug, w, n) on hustles.slug = t.slug;

insert into regional_trends (country_code, hustle_id, trend_weight, note)
select 'AU', id, w, n from hustles join (values
  ('freelance-writing', 60, 'Stable, smaller market'),
  ('virtual-assistant', 58, 'Steady demand'),
  ('bookkeeping-small-business', 60, 'Consistent small-business demand'),
  ('freelance-graphic-design', 58, 'Solid but competitive'),
  ('niche-content-channel', 68, 'Growing creator economy'),
  ('email-newsletter', 58, 'Steady niche growth'),
  ('online-coaching', 68, 'Strong wellness/coaching culture'),
  ('retail-arbitrage-reselling', 50, 'Moderate demand'),
  ('print-on-demand-store', 55, 'Solid, moderate competition'),
  ('handmade-etsy-shop', 65, 'Healthy maker culture'),
  ('pet-sitting-dog-walking', 82, 'Very high pet ownership and strong pet-services demand'),
  ('home-services-cleaning-lawn', 72, 'Climate and lifestyle drive strong lawn/cleaning demand'),
  ('digital-templates', 58, 'Growing steadily'),
  ('delivery-rideshare-stacking', 62, 'Solid urban gig delivery demand')
) as t(slug, w, n) on hustles.slug = t.slug;

insert into regional_trends (country_code, hustle_id, trend_weight, note)
select 'IN', id, w, n from hustles join (values
  ('freelance-writing', 78, 'Large, active English-language freelance writing market'),
  ('virtual-assistant', 75, 'Strong remote-services talent pool'),
  ('bookkeeping-small-business', 68, 'Growing remote accounting/bookkeeping outsourcing'),
  ('freelance-graphic-design', 72, 'Large, competitive creative-services market'),
  ('niche-content-channel', 80, 'Explosive creator economy growth'),
  ('email-newsletter', 50, 'Smaller local sponsorship market so far'),
  ('online-coaching', 60, 'Growing, especially in tech/exam-prep coaching'),
  ('retail-arbitrage-reselling', 45, 'Common informally, less structured as a hustle'),
  ('print-on-demand-store', 48, 'Logistics costs limit local viability'),
  ('handmade-etsy-shop', 40, 'Smaller crafts-export market'),
  ('pet-sitting-dog-walking', 30, 'Not yet a common paid local service'),
  ('home-services-cleaning-lawn', 42, 'Common but often informal/low-rate'),
  ('digital-templates', 70, 'Strong digital-product awareness among remote/tech workers'),
  ('delivery-rideshare-stacking', 85, 'Rapid growth in app-based delivery gig work')
) as t(slug, w, n) on hustles.slug = t.slug;
