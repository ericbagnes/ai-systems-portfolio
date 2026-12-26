-- Both delivery-rideshare-stacking and retail-arbitrage-reselling Setup steps referred
-- users to "the roadmap page above" for country-specific platforms, but that copy was
-- written before the RegionalPlatforms panel existed on this same page — it now reads
-- as if it's pointing somewhere else. Point it at the actual panel instead.

update hustle_roadmap_phases
set steps = '[
  {"title": "Sign up for 2-3 platforms", "description": "Running multiple apps at once is what maximizes hourly pay — see \"Available where you are\" above for platforms specific to your country."},
  {"title": "Learn peak-time patterns in your area", "description": "Knowing when demand spikes changes your earnings significantly."},
  {"title": "Set a weekly schedule", "description": "Treat it like a real shift, not random spare time."}
]'::jsonb
where phase_order = 1
  and hustle_id = (select id from hustles where slug = 'delivery-rideshare-stacking');

update hustle_roadmap_phases
set steps = '[
  {"title": "Pick 2-3 sourcing spots", "description": "Thrift stores, clearance sections, and liquidation listings near you."},
  {"title": "Choose your selling platform", "description": "eBay and Facebook Marketplace work almost everywhere — see \"Available where you are\" above for platforms specific to your country."},
  {"title": "Learn to check resale value on the spot", "description": "Use eBay''s \"sold listings\" filter (not asking prices) to check real resale value before you buy."}
]'::jsonb
where phase_order = 1
  and hustle_id = (select id from hustles where slug = 'retail-arbitrage-reselling');
