-- Wires the expanded quiz strength options (see src/data/quiz-config.ts) into the scoring
-- engine, same pattern as 0003_expand_interest_tags.sql. New strength values only mean
-- something if at least one hustle's tags reference them.

update hustles set secondary_tags = secondary_tags || array['leadership', 'networking_skill', 'confident_speaker']
  where slug = 'online-coaching';

update hustles set secondary_tags = secondary_tags || array['leadership', 'multitasking', 'time_management']
  where slug = 'virtual-assistant';

update hustles set secondary_tags = secondary_tags || array['negotiation', 'financial_literacy', 'time_management']
  where slug = 'bookkeeping-small-business';

update hustles set secondary_tags = secondary_tags || array['negotiation']
  where slug = 'freelance-graphic-design';

update hustles set secondary_tags = secondary_tags || array['negotiation', 'adaptability']
  where slug = 'retail-arbitrage-reselling';

update hustles set secondary_tags = secondary_tags || array['financial_literacy', 'research_skill']
  where slug = 'digital-templates';

update hustles set secondary_tags = secondary_tags || array['adaptability', 'resilience']
  where slug = 'delivery-rideshare-stacking';

update hustles set secondary_tags = secondary_tags || array['multitasking']
  where slug = 'home-services-cleaning-lawn';

update hustles set secondary_tags = secondary_tags || array['networking_skill', 'research_skill']
  where slug = 'freelance-writing';

update hustles set secondary_tags = secondary_tags || array['resilience', 'confident_speaker']
  where slug = 'niche-content-channel';
