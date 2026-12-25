-- Real, currently-operating platform names per country, surfaced on the result screen's
-- Best Match card and on the roadmap. Deliberately scoped to the two categories where major,
-- stable, well-known platforms genuinely vary by country and the names are confidently
-- current — delivery/rideshare and resale marketplaces. Not extended to categories (e.g.
-- local home services) where platform availability is less certain per market; missing
-- coverage for a (country, hustle) pair simply renders nothing client-side, never a guess.

create table regional_platforms (
  id uuid primary key default gen_random_uuid(),
  country_code text not null,        -- ISO 3166-1 alpha-2
  hustle_id uuid not null references hustles(id) on delete cascade,
  platforms text[] not null,
  updated_at timestamptz not null default now(),
  unique (country_code, hustle_id)
);

alter table regional_platforms enable row level security;

create policy "regional platforms are publicly readable" on regional_platforms
  for select using (true);

insert into regional_platforms (country_code, hustle_id, platforms)
select country_code, id, platforms from hustles join (values
  ('US', array['DoorDash', 'Uber Eats', 'Instacart', 'Uber', 'Lyft']),
  ('PH', array['FoodPanda', 'Grab', 'Lalamove', 'Angkas']),
  ('GB', array['Deliveroo', 'Just Eat', 'Uber Eats', 'Uber']),
  ('CA', array['DoorDash', 'Uber Eats', 'SkipTheDishes', 'Uber']),
  ('AU', array['Uber Eats', 'DoorDash', 'Menulog', 'Uber']),
  ('IN', array['Zomato', 'Swiggy', 'Uber', 'Ola', 'Rapido'])
) as t(country_code, platforms) on hustles.slug = 'delivery-rideshare-stacking';

insert into regional_platforms (country_code, hustle_id, platforms)
select country_code, id, platforms from hustles join (values
  ('US', array['eBay', 'Facebook Marketplace', 'Poshmark', 'Mercari']),
  ('PH', array['Facebook Marketplace', 'Carousell', 'Shopee']),
  ('GB', array['eBay', 'Facebook Marketplace', 'Vinted', 'Depop']),
  ('CA', array['Facebook Marketplace', 'eBay', 'Kijiji']),
  ('AU', array['Facebook Marketplace', 'eBay', 'Gumtree']),
  ('IN', array['OLX', 'Facebook Marketplace', 'Quikr'])
) as t(country_code, platforms) on hustles.slug = 'retail-arbitrage-reselling';
