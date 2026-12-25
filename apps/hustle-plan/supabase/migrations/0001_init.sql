-- The Hustle Plan — initial schema, RLS policies, and hustle catalog seed data.
-- See apps/hustle-plan/AGENTS.md for the architecture this schema supports.

create extension if not exists pgcrypto;

-- ============================================================================
-- Tables
-- ============================================================================

create table hustles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  tagline text not null,
  category text not null check (category in ('service', 'content', 'ecommerce', 'local', 'digital_product', 'gig')),
  description text not null,
  startup_cost_tier smallint not null check (startup_cost_tier between 0 and 3),
  time_commitment_tier smallint not null check (time_commitment_tier between 0 and 3),
  risk_tier smallint not null check (risk_tier between 0 and 2),
  income_speed_tier smallint not null check (income_speed_tier between 0 and 2),
  location_dependency text not null check (location_dependency in ('remote', 'local', 'hybrid')),
  age_min smallint not null default 0,
  primary_tags text[] not null default '{}',
  secondary_tags text[] not null default '{}',
  leverage_tags text[] not null default '{}',
  tools_required text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table hustle_roadmap_phases (
  id uuid primary key default gen_random_uuid(),
  hustle_id uuid not null references hustles(id) on delete cascade,
  phase_order smallint not null,
  phase_title text not null,
  phase_timeframe text not null,
  steps jsonb not null,
  unique (hustle_id, phase_order)
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table quiz_responses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb not null,
  quiz_version text not null default 'v1',
  created_at timestamptz not null default now()
);

create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_response_id uuid not null references quiz_responses(id) on delete cascade,
  hustle_id uuid not null references hustles(id),
  shortlist jsonb not null,
  rationale text not null,
  confidence text check (confidence in ('low', 'medium', 'high')),
  is_current boolean not null default true,
  completed_step_ids text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Row Level Security
-- ============================================================================

alter table hustles enable row level security;
alter table hustle_roadmap_phases enable row level security;
alter table profiles enable row level security;
alter table quiz_responses enable row level security;
alter table plans enable row level security;

create policy "hustles are publicly readable" on hustles
  for select using (true);

create policy "roadmap phases are publicly readable" on hustle_roadmap_phases
  for select using (true);

create policy "users manage their own profile" on profiles
  for select using (auth.uid() = id);
create policy "users update their own profile" on profiles
  for update using (auth.uid() = id);

create policy "users manage their own quiz responses" on quiz_responses
  for select using (auth.uid() = user_id);
create policy "users insert their own quiz responses" on quiz_responses
  for insert with check (auth.uid() = user_id);

create policy "users manage their own plans" on plans
  for select using (auth.uid() = user_id);
create policy "users insert their own plans" on plans
  for insert with check (auth.uid() = user_id);
create policy "users update their own plans" on plans
  for update using (auth.uid() = user_id);

-- ============================================================================
-- Triggers
-- ============================================================================

-- Create a profile row automatically when a new auth user signs up.
create function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- Only one "current" plan per user — flip prior plans to not-current on new insert.
create function unset_previous_current_plan()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.plans
  set is_current = false
  where user_id = new.user_id and id != new.id and is_current = true;
  return new;
end;
$$;

create trigger on_plan_created
  after insert on plans
  for each row execute procedure unset_previous_current_plan();

-- ============================================================================
-- Hustle catalog seed data (14 hustles, 6 categories)
-- ============================================================================

insert into hustles (slug, name, tagline, category, description, startup_cost_tier, time_commitment_tier, risk_tier, income_speed_tier, location_dependency, age_min, primary_tags, secondary_tags, leverage_tags, tools_required) values
('freelance-writing', 'Freelance Writing', 'Get paid to write for businesses that need words, fast.',
 'service', 'Businesses constantly need blog posts, email copy, and website content, and most would rather pay someone than write it themselves. Low startup cost, remote, and you get paid per project from week one.',
 0, 1, 0, 0, 'remote', 16,
 array['writing_content', 'communication'], array['organization', 'discipline', 'office_admin'], array['existing_audience', 'industry_contacts'], array['laptop']),

('virtual-assistant', 'Virtual Assistant', 'Turn organization and reliability into billable hours for busy founders.',
 'service', 'Small business owners and solo founders constantly need help with inbox triage, scheduling, and admin — and would rather pay an assistant than drown in it. Almost zero startup cost, fully remote.',
 0, 1, 0, 0, 'remote', 16,
 array['organizing_admin', 'organization'], array['communication', 'attention_to_detail', 'office_admin', 'customer_service'], array['industry_contacts'], array['laptop', 'smartphone']),

('bookkeeping-small-business', 'Bookkeeping for Small Business', 'Small businesses will always need someone to keep the books straight.',
 'service', 'Most small business owners hate bookkeeping and are happy to outsource it. A short certification builds trust fast, and clients tend to stick around for years once you are set up.',
 1, 1, 0, 1, 'remote', 18,
 array['numbers_finance', 'attention_to_detail'], array['organization', 'discipline', 'office_admin'], array['industry_contacts'], array['laptop']),

('freelance-graphic-design', 'Freelance Graphic Design', 'Turn a good eye into paid work for brands that need visuals.',
 'service', 'Every business needs logos, social graphics, and marketing visuals. If you can already design, this converts that skill into income with almost no startup cost.',
 1, 1, 0, 0, 'remote', 16,
 array['design_visual', 'creativity'], array['technical_skills', 'attention_to_detail'], array['existing_audience'], array['laptop', 'design_software']),

('niche-content-channel', 'Niche Content Channel', 'Build an audience around one topic you actually care about.',
 'content', 'Consistent, focused content (YouTube, TikTok, or IG) in a specific niche builds an audience that can be monetized through sponsorships, affiliate links, and eventually your own products. Slower to pay off, but scalable.',
 0, 2, 1, 2, 'remote', 13,
 array['writing_content', 'creativity'], array['design_visual', 'communication'], array['existing_audience', 'camera_equipment'], array['smartphone', 'camera']),

('email-newsletter', 'Email Newsletter', 'Own your audience directly instead of renting it from a platform.',
 'content', 'A focused newsletter in a specific niche builds a direct line to readers that monetizes through sponsorships and affiliate deals. Slower start than social content, but the audience is yours, not the algorithm''s.',
 0, 1, 1, 2, 'remote', 16,
 array['writing_content'], array['organization', 'sales_persuasion', 'communication'], array['existing_audience'], array['laptop']),

('online-coaching', 'Online Coaching', 'Package what you know into paid 1:1 or group coaching.',
 'content', 'If you have real experience or results in something (fitness, career, a skill), people will pay for structured guidance. Low startup cost, and you can start with just one client.',
 0, 1, 1, 1, 'remote', 18,
 array['teaching_coaching', 'communication'], array['people_skills', 'fitness_wellness'], array['existing_audience', 'industry_contacts'], array['smartphone', 'laptop']),

('retail-arbitrage-reselling', 'Retail & Thrift Arbitrage Reselling', 'Buy underpriced, sell for what it''s actually worth.',
 'ecommerce', 'Source underpriced items from clearance racks, thrift stores, and liquidation sales, then resell them online for a markup. Fast cash flow, but takes real time sourcing and listing.',
 1, 1, 1, 0, 'hybrid', 16,
 array['sales_persuasion', 'organizing_admin'], array['attention_to_detail', 'numbers_finance', 'retail'], array['car', 'storage_space'], array['smartphone', 'car', 'storage_space']),

('print-on-demand-store', 'Print-on-Demand Store', 'Design it once, let a printer handle the rest.',
 'ecommerce', 'Sell custom-designed apparel and products without holding inventory — a print-on-demand partner handles printing and shipping per order. Startup cost is mostly your time designing and marketing.',
 1, 1, 1, 1, 'remote', 16,
 array['design_visual', 'creativity'], array['sales_persuasion', 'organizing_admin'], array['existing_audience'], array['laptop', 'design_software']),

('handmade-etsy-shop', 'Handmade Etsy Shop', 'Sell what you make with your hands to people who want exactly that.',
 'ecommerce', 'If you already make things — jewelry, candles, art, clothing — an Etsy shop turns that into recurring income. Higher time investment than pure digital hustles, but strong margins and loyal repeat buyers.',
 1, 2, 1, 1, 'hybrid', 16,
 array['creativity', 'fashion_style'], array['attention_to_detail', 'organizing_admin'], array['existing_audience', 'spare_room'], array['craft_tools', 'smartphone']),

('pet-sitting-dog-walking', 'Pet Sitting & Dog Walking', 'Turn a love of animals into fast, local income.',
 'local', 'Near-zero startup cost, flexible hours, and demand in almost every neighborhood. Great if you want cash flow fast without much capital.',
 0, 0, 0, 0, 'local', 14,
 array['animals_pets', 'physical_stamina'], array['communication', 'discipline'], array['car'], array['smartphone']),

('home-services-cleaning-lawn', 'Home Services (Cleaning / Lawn Care)', 'Reliable, hands-on work that pays the same day.',
 'local', 'Cleaning and lawn care are always in demand locally and pay quickly. Physical, but low startup cost and you can be earning within your first week.',
 1, 2, 0, 0, 'local', 16,
 array['outdoors_manual', 'physical_stamina'], array['discipline', 'organizing_admin', 'skilled_trade'], array['car', 'storage_space'], array['car']),

('digital-templates', 'Digital Templates', 'Build it once, sell it forever.',
 'digital_product', 'Notion templates, spreadsheets, or design assets sold on Etsy or your own site are pure margin after the initial build. Slower to gain traction, but scales without added time per sale.',
 0, 1, 1, 2, 'remote', 16,
 array['organizing_admin', 'design_visual'], array['creativity', 'technical_skills'], array['existing_audience'], array['laptop', 'design_software']),

('delivery-rideshare-stacking', 'Delivery & Rideshare Gig Stacking', 'Turn your car into predictable, on-demand income.',
 'gig', 'Running multiple delivery/rideshare apps at once maximizes hourly earnings with almost no ramp-up time. Fast cash, flexible schedule, but caps out on income ceiling.',
 1, 1, 0, 0, 'local', 18,
 array['outdoors_manual'], array['discipline', 'customer_service'], array['car'], array['car', 'smartphone']);

-- ============================================================================
-- Roadmap phases (Setup / First Client-Sale / Systemize / Scale per hustle)
-- ============================================================================

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Pick a niche", "description": "Choose one industry to write about first — generalists are harder to sell."},
  {"title": "Build 3 sample pieces", "description": "Write spec samples in your niche so you have something to show with zero clients yet."},
  {"title": "Set up a simple portfolio", "description": "One page with your samples, a short bio, and a way to contact you."}
]'::jsonb from hustles where slug = 'freelance-writing'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Pitch 10 businesses directly", "description": "Cold email or DM small businesses in your niche with a specific idea for their content."},
  {"title": "Apply to 5 freelance platforms/postings", "description": "Use these as a backup channel, not your main strategy."},
  {"title": "Land your first paid piece", "description": "Even a small one — it becomes your first real testimonial."}
]'::jsonb from hustles where slug = 'freelance-writing'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Set a repeatable rate card", "description": "Stop quoting from scratch every time."},
  {"title": "Ask every client for a referral", "description": "Referred clients close faster and pay better."},
  {"title": "Build a simple intake + invoicing process", "description": "So you spend time writing, not chasing admin."}
]'::jsonb from hustles where slug = 'freelance-writing'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Raise your rates", "description": "Once you have 3+ testimonials, raise prices for new clients."},
  {"title": "Move to retainers", "description": "Trade one-off gigs for monthly retainer clients — more predictable income."},
  {"title": "Consider subcontracting overflow", "description": "Once you are turning down work, you have a real business."}
]'::jsonb from hustles where slug = 'freelance-writing';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Decide your core services", "description": "Inbox management, scheduling, and light research is the easiest starting bundle."},
  {"title": "Pick your tools", "description": "A shared calendar, a task board, and one communication channel is enough to start."},
  {"title": "Write a one-page service sheet", "description": "What you do, what it costs, and how clients get in touch."}
]'::jsonb from hustles where slug = 'virtual-assistant'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Reach out to 10 solo founders/small teams", "description": "Founders running lean are your best-fit first clients."},
  {"title": "Offer a trial week", "description": "Lower the risk of hiring someone they have never worked with."},
  {"title": "Land your first retainer client", "description": "Even 5 hrs/week is a real foothold."}
]'::jsonb from hustles where slug = 'virtual-assistant'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Standardize your onboarding", "description": "A short intake form saves you re-explaining your process every time."},
  {"title": "Track hours cleanly", "description": "Simple time tracking builds trust and makes invoicing painless."},
  {"title": "Ask for a testimonial", "description": "Use it to land the next client faster."}
]'::jsonb from hustles where slug = 'virtual-assistant'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Raise rates for new clients", "description": "Once you are consistently booked, price accordingly."},
  {"title": "Specialize", "description": "Niche down into one type of client (e.g. coaches, agencies) to command higher rates."},
  {"title": "Bring on a second VA", "description": "Once you are turning down work, you can broker overflow."}
]'::jsonb from hustles where slug = 'virtual-assistant';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Get certified", "description": "A short bookkeeping or QuickBooks certification builds instant credibility."},
  {"title": "Set up your software", "description": "Pick one bookkeeping platform and learn it well before pitching anyone."},
  {"title": "Write a simple pricing menu", "description": "Flat monthly rate by transaction volume is easiest to sell."}
]'::jsonb from hustles where slug = 'bookkeeping-small-business'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Reach out to local small businesses", "description": "Retail shops, contractors, and restaurants are chronically behind on books."},
  {"title": "Offer a free books cleanup audit", "description": "Shows value immediately and often reveals the sale itself."},
  {"title": "Sign your first monthly client", "description": "Bookkeeping clients are sticky — the first one matters most."}
]'::jsonb from hustles where slug = 'bookkeeping-small-business'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Build a monthly close checklist", "description": "So every client gets the same reliable process."},
  {"title": "Automate bank feeds", "description": "Cuts your per-client time significantly."},
  {"title": "Ask for referrals to their network", "description": "Small business owners talk to other small business owners."}
]'::jsonb from hustles where slug = 'bookkeeping-small-business'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Add tax-season add-ons", "description": "Upsell existing clients on tax prep coordination."},
  {"title": "Raise monthly rates", "description": "Once your client roster is stable, reprice new signups higher."},
  {"title": "Bring on a part-time bookkeeper", "description": "Once volume exceeds what you can do solo."}
]'::jsonb from hustles where slug = 'bookkeeping-small-business';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Build a focused portfolio", "description": "5-8 strong pieces beat 30 mediocre ones."},
  {"title": "Pick a design niche", "description": "Logos, social content, or pitch decks — pick one to lead with."},
  {"title": "Set your starting rates", "description": "Check 3 comparable freelancers before pricing yourself."}
]'::jsonb from hustles where slug = 'freelance-graphic-design'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Pitch 10 small businesses/creators", "description": "Look for outdated branding as your opening line."},
  {"title": "Post in 2-3 relevant online communities", "description": "Design-adjacent communities often have real client leads."},
  {"title": "Deliver your first paid project", "description": "Overdeliver slightly on your first job — it is your best marketing."}
]'::jsonb from hustles where slug = 'freelance-graphic-design'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Create a project brief template", "description": "Cuts back-and-forth and scope creep."},
  {"title": "Package your services into tiers", "description": "Makes it easier for clients to say yes without custom quoting."},
  {"title": "Build a repeat-client habit", "description": "Follow up with past clients when they likely need refreshed visuals."}
]'::jsonb from hustles where slug = 'freelance-graphic-design'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Raise your rates", "description": "Once your portfolio has real client logos, price up."},
  {"title": "Move to retainer clients", "description": "Ongoing content needs beat one-off projects for stability."},
  {"title": "Consider productizing a service", "description": "E.g. a flat-rate logo package you can sell repeatedly."}
]'::jsonb from hustles where slug = 'freelance-graphic-design';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Pick one narrow topic", "description": "The more specific, the easier it is to stand out early."},
  {"title": "Choose your primary platform", "description": "Go where your content format and audience already are."},
  {"title": "Post your first 5 pieces", "description": "Consistency beats production value at this stage."}
]'::jsonb from hustles where slug = 'niche-content-channel'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Post on a fixed schedule", "description": "Pick a cadence you can actually sustain, then stick to it."},
  {"title": "Engage with 10 accounts in your niche daily", "description": "Discovery comes from the community, not just the algorithm."},
  {"title": "Track what actually resonates", "description": "Double down on your best-performing formats."}
]'::jsonb from hustles where slug = 'niche-content-channel'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Batch-produce content", "description": "Film/write a week at a time instead of daily scrambling."},
  {"title": "Start an email list from day one", "description": "You own that audience even if a platform changes its algorithm."},
  {"title": "Reach out to 5 small sponsors in your niche", "description": "Even a small audience can land a first paid mention."}
]'::jsonb from hustles where slug = 'niche-content-channel'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Add affiliate links to relevant products", "description": "Passive income layered on top of content you are already making."},
  {"title": "Launch a small digital product", "description": "A guide or template sells directly to an audience that already trusts you."},
  {"title": "Repurpose content across platforms", "description": "One piece of content, multiple formats, multiplied reach."}
]'::jsonb from hustles where slug = 'niche-content-channel';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Define your one clear topic", "description": "A newsletter about everything is a newsletter about nothing."},
  {"title": "Pick a simple email platform", "description": "Choose one with built-in monetization tools for later."},
  {"title": "Write your first 3 issues before launch", "description": "So you are not writing from zero the week you announce it."}
]'::jsonb from hustles where slug = 'email-newsletter'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Launch to your existing network first", "description": "Personal shares beat cold discovery early on."},
  {"title": "Publish weekly without fail", "description": "Consistency is what turns subscribers into a real list."},
  {"title": "Add a simple signup incentive", "description": "A short guide or checklist boosts opt-ins meaningfully."}
]'::jsonb from hustles where slug = 'email-newsletter'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Track open and click rates", "description": "Know what content actually drives engagement."},
  {"title": "Build a simple content calendar", "description": "Removes the blank-page problem every week."},
  {"title": "Pitch your first small sponsor", "description": "Even 500 engaged subscribers can land a first paid mention."}
]'::jsonb from hustles where slug = 'email-newsletter'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Formalize a sponsorship rate card", "description": "Price by subscriber count and engagement, not guesswork."},
  {"title": "Add affiliate partnerships", "description": "Layer in passive revenue between sponsor slots."},
  {"title": "Cross-promote with adjacent newsletters", "description": "Swap mentions with non-competing lists in nearby niches."}
]'::jsonb from hustles where slug = 'email-newsletter';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Define your coaching outcome", "description": "Be specific about the result you help people get, not just the topic."},
  {"title": "Design a simple 4-6 week program", "description": "Structure beats ad-hoc calls for both results and pricing power."},
  {"title": "Set an intro price for early clients", "description": "Lower barrier now, in exchange for testimonials."}
]'::jsonb from hustles where slug = 'online-coaching'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Offer free intro calls to your network", "description": "Your first clients almost always come from people who already know you."},
  {"title": "Convert 2-3 calls into paying clients", "description": "Even at a discounted rate, this is proof of concept."},
  {"title": "Collect a testimonial from your first result", "description": "This becomes your core sales asset going forward."}
]'::jsonb from hustles where slug = 'online-coaching'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Build a repeatable onboarding flow", "description": "Intake form, kickoff call, shared tracking doc."},
  {"title": "Standardize your program materials", "description": "Stop rebuilding content from scratch per client."},
  {"title": "Ask every client for a referral at program end", "description": "This is your highest-converting lead source."}
]'::jsonb from hustles where slug = 'online-coaching'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Raise your price to market rate", "description": "Drop the intro pricing once you have real testimonials."},
  {"title": "Test a group cohort format", "description": "Serves more clients per hour of your time."},
  {"title": "Build a waitlist", "description": "Once you are consistently full, scarcity becomes part of your pitch."}
]'::jsonb from hustles where slug = 'online-coaching';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Pick 2-3 sourcing spots", "description": "Thrift stores, clearance sections, and liquidation listings near you."},
  {"title": "Choose your selling platform", "description": "Match the platform to what you plan to sell."},
  {"title": "Learn to check resale value on the spot", "description": "A quick app lookup habit prevents bad buys."}
]'::jsonb from hustles where slug = 'retail-arbitrage-reselling'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Source and list your first 20 items", "description": "Volume matters more than perfection early on."},
  {"title": "Write clear, honest listings", "description": "Good photos and accurate condition notes reduce returns and disputes."},
  {"title": "Make your first 5 sales", "description": "Use these to learn what categories actually move."}
]'::jsonb from hustles where slug = 'retail-arbitrage-reselling'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Track cost vs. sale price per item", "description": "Know your real margin, not just revenue."},
  {"title": "Build a sourcing route and schedule", "description": "Consistent sourcing beats sporadic thrifting trips."},
  {"title": "Batch photography and listing", "description": "Turns listing from a chore into an efficient weekly block."}
]'::jsonb from hustles where slug = 'retail-arbitrage-reselling'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Specialize in your best-margin category", "description": "Focus sourcing time where returns are highest."},
  {"title": "Consider wholesale/liquidation pallets", "description": "Bigger upfront cost, but lower per-item sourcing time."},
  {"title": "Bring on help for listing or shipping", "description": "Once volume outpaces your own hours."}
]'::jsonb from hustles where slug = 'retail-arbitrage-reselling';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Pick a print-on-demand partner", "description": "Compare product range, print quality, and shipping times."},
  {"title": "Design your first 10 products", "description": "One consistent visual style is easier to market than a scattered mix."},
  {"title": "Set up your storefront", "description": "A simple, focused store beats a cluttered catalog."}
]'::jsonb from hustles where slug = 'print-on-demand-store'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Share your store with your existing network", "description": "First sales validate the designs before you spend on ads."},
  {"title": "Post product previews on social", "description": "Consistent visual posting drives organic discovery."},
  {"title": "Make your first 10 sales", "description": "Use these to see which designs actually convert."}
]'::jsonb from hustles where slug = 'print-on-demand-store'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Double down on best-selling designs", "description": "Expand your top performers into new product types."},
  {"title": "Set up basic email capture", "description": "Turns one-time buyers into a list you can re-market to."},
  {"title": "Test one small paid ad campaign", "description": "Validate demand before scaling ad spend."}
]'::jsonb from hustles where slug = 'print-on-demand-store'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Expand into a second product line", "description": "Diversify beyond your original design set."},
  {"title": "Build a consistent release calendar", "description": "Regular drops keep your audience checking back."},
  {"title": "Scale ad spend on proven winners", "description": "Only after you have consistent, positive margin per sale."}
]'::jsonb from hustles where slug = 'print-on-demand-store';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Refine your best product", "description": "Pick the one item you make best, not everything you can make."},
  {"title": "Take real product photos", "description": "Good photography matters more than almost anything else on Etsy."},
  {"title": "Write SEO-friendly listings", "description": "Titles and tags that match what buyers actually search."}
]'::jsonb from hustles where slug = 'handmade-etsy-shop'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "List your first 10-15 items", "description": "A small but focused catalog beats one lonely listing."},
  {"title": "Share your shop with your network", "description": "Early sales and reviews build the trust new buyers look for."},
  {"title": "Get your first 5 sales and reviews", "description": "Reviews are the single biggest driver of future Etsy sales."}
]'::jsonb from hustles where slug = 'handmade-etsy-shop'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Streamline your production process", "description": "Batch materials and steps to cut time per item."},
  {"title": "Set up a simple fulfillment routine", "description": "Consistent packaging and shipping times build repeat buyers."},
  {"title": "Test 2-3 new product variations", "description": "Expand off your proven best-seller."}
]'::jsonb from hustles where slug = 'handmade-etsy-shop'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Raise prices to reflect demand", "description": "Once you are consistently selling out, price up."},
  {"title": "Consider wholesale to local shops", "description": "A second sales channel beyond Etsy alone."},
  {"title": "Bring in help for production or shipping", "description": "Once orders outpace your own hours."}
]'::jsonb from hustles where slug = 'handmade-etsy-shop';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Decide your service area", "description": "A tight radius you can actually reach on short notice."},
  {"title": "Create listings on 2 platforms", "description": "Plus a simple flyer for local vets and pet stores."},
  {"title": "Set your rates", "description": "Check 3 local competitors before pricing yourself."}
]'::jsonb from hustles where slug = 'pet-sitting-dog-walking'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Offer a discounted first walk", "description": "Lower the risk of trying you out."},
  {"title": "Ask neighbors and local Facebook groups", "description": "Your first clients are usually hyper-local."},
  {"title": "Get your first 5-star review", "description": "This is what actually drives new bookings."}
]'::jsonb from hustles where slug = 'pet-sitting-dog-walking'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Set up recurring bookings", "description": "Turn one-off walks into standing weekly clients."},
  {"title": "Use a scheduling app", "description": "Stop managing bookings by text."},
  {"title": "Build a referral habit", "description": "Ask every happy client to tell one neighbor."}
]'::jsonb from hustles where slug = 'pet-sitting-dog-walking'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Add boarding or pet sitting", "description": "Higher-margin than walks alone."},
  {"title": "Raise prices for new clients", "description": "Once you are consistently booked out."},
  {"title": "Bring on a second walker", "description": "If demand outpaces your own hours."}
]'::jsonb from hustles where slug = 'pet-sitting-dog-walking';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Pick your service (cleaning or lawn care)", "description": "Start with one — you can add the other later."},
  {"title": "Get basic supplies/equipment", "description": "You likely already own most of what you need to start."},
  {"title": "Set your rates", "description": "Check 3 local competitors before pricing yourself."}
]'::jsonb from hustles where slug = 'home-services-cleaning-lawn'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Post in local community groups", "description": "Neighborhood Facebook/Nextdoor groups convert well for local services."},
  {"title": "Offer a first-job discount", "description": "Lower the risk of trying an unproven provider."},
  {"title": "Get your first 5-star review", "description": "This drives most of your future bookings."}
]'::jsonb from hustles where slug = 'home-services-cleaning-lawn'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Set up recurring bookings", "description": "Weekly/biweekly clients are far more valuable than one-offs."},
  {"title": "Use a simple scheduling + invoicing tool", "description": "Stops you from managing everything by text."},
  {"title": "Build a referral habit", "description": "Ask every satisfied client to refer one neighbor."}
]'::jsonb from hustles where slug = 'home-services-cleaning-lawn'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Add the second service line", "description": "Cross-sell cleaning to lawn clients or vice versa."},
  {"title": "Raise prices for new clients", "description": "Once you are consistently booked out."},
  {"title": "Hire your first helper", "description": "Once demand outpaces what you can do solo."}
]'::jsonb from hustles where slug = 'home-services-cleaning-lawn';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Pick your template format", "description": "Notion, spreadsheets, or design templates — match your actual skill."},
  {"title": "Build your first flagship template", "description": "One polished product beats five rushed ones."},
  {"title": "Set up a simple storefront", "description": "Etsy or Gumroad both work well to start."}
]'::jsonb from hustles where slug = 'digital-templates'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Share it with your existing network", "description": "First sales and feedback come from people who already trust you."},
  {"title": "Write an SEO-friendly listing", "description": "Titles and tags matter more than almost anything else here."},
  {"title": "Get your first 10 sales", "description": "Use early feedback to refine the product."}
]'::jsonb from hustles where slug = 'digital-templates'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Build a second template", "description": "Cross-sell to buyers of your first product."},
  {"title": "Set up a simple email capture", "description": "Build a list you can notify about new releases."},
  {"title": "Collect and showcase reviews", "description": "Social proof is the biggest lever for a passive product."}
]'::jsonb from hustles where slug = 'digital-templates'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Build out a small product line", "description": "A bundle sells better than any single template alone."},
  {"title": "Test a small ad or affiliate push", "description": "Only once you have proof the product converts organically."},
  {"title": "Repurpose content to drive traffic", "description": "Tutorials and previews built around your templates."}
]'::jsonb from hustles where slug = 'digital-templates';

insert into hustle_roadmap_phases (hustle_id, phase_order, phase_title, phase_timeframe, steps)
select id, 1, 'Setup', 'Week 1–2', '[
  {"title": "Sign up for 2-3 platforms", "description": "Running multiple apps at once is what maximizes hourly pay."},
  {"title": "Learn peak-time patterns in your area", "description": "Knowing when demand spikes changes your earnings significantly."},
  {"title": "Set a weekly schedule", "description": "Treat it like a real shift, not random spare time."}
]'::jsonb from hustles where slug = 'delivery-rideshare-stacking'
union all select id, 2, 'First Client', 'Month 1', '[
  {"title": "Work your first full week", "description": "Track actual hourly earnings after gas and platform fees."},
  {"title": "Identify your most profitable platform/time combo", "description": "Not all apps or hours pay the same in your area."},
  {"title": "Build your rating with quality service", "description": "Higher ratings unlock better order priority on most platforms."}
]'::jsonb from hustles where slug = 'delivery-rideshare-stacking'
union all select id, 3, 'Systemize', 'Month 2–3', '[
  {"title": "Lock in your highest-earning schedule", "description": "Stop guessing — work the windows that actually pay."},
  {"title": "Track expenses for tax purposes", "description": "Mileage and gas are deductible and add up fast."},
  {"title": "Cut low-performing platforms", "description": "Focus effort on whichever 1-2 apps pay best for you."}
]'::jsonb from hustles where slug = 'delivery-rideshare-stacking'
union all select id, 4, 'Scale', 'Month 4+', '[
  {"title": "Optimize for the highest-paying order types", "description": "Some categories (catering, large orders) pay meaningfully more."},
  {"title": "Treat it as a bridge, not a ceiling", "description": "Use the flexible income while building toward a higher-leverage hustle."},
  {"title": "Reassess quarterly", "description": "Gig pay/rules change often — revisit your platform mix regularly."}
]'::jsonb from hustles where slug = 'delivery-rideshare-stacking';
