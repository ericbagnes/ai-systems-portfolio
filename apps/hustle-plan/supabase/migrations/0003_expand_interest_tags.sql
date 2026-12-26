-- Wires the expanded quiz interest options (see src/data/quiz-config.ts) into the scoring
-- engine. New interest values only mean something if at least one hustle's tags reference
-- them — this appends the new tags to the handful of hustles they genuinely fit, rather
-- than touching the whole catalog. Existing tags are untouched.

update hustles set secondary_tags = secondary_tags || array['photography', 'music_audio', 'gaming', 'travel', 'performing_speaking']
  where slug = 'niche-content-channel';

update hustles set secondary_tags = secondary_tags || array['photography']
  where slug = 'print-on-demand-store';

update hustles set secondary_tags = secondary_tags || array['travel', 'performing_speaking', 'volunteering_causes']
  where slug = 'online-coaching';

update hustles set secondary_tags = secondary_tags || array['beauty_selfcare', 'diy_making']
  where slug = 'handmade-etsy-shop';

update hustles set secondary_tags = secondary_tags || array['cars_mechanics', 'gardening']
  where slug = 'home-services-cleaning-lawn';

update hustles set secondary_tags = secondary_tags || array['cars_mechanics']
  where slug = 'delivery-rideshare-stacking';

update hustles set secondary_tags = secondary_tags || array['reading_research']
  where slug = 'freelance-writing';

update hustles set secondary_tags = secondary_tags || array['reading_research', 'money_game']
  where slug = 'bookkeeping-small-business';

update hustles set secondary_tags = secondary_tags || array['money_game']
  where slug = 'digital-templates';
