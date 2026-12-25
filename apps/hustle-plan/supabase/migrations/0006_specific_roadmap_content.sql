-- "Spoon-feed the roadmap" — replaces generic phrasing in every hustle's Setup phase
-- (phase_order = 1) with real, currently-operating tools and platforms named directly,
-- so a user reading their roadmap has an actual place to click, not a category to guess at.
-- Full-array replacement per Postgres jsonb semantics, so each UPDATE restates all 3 steps
-- for that phase even where only one step's wording changed.

update hustle_roadmap_phases set steps = '[
  {"title": "Pick a niche", "description": "Choose one industry to write about first — generalists are harder to sell."},
  {"title": "Build 3 sample pieces", "description": "Write spec samples in your niche so you have something to show with zero clients yet."},
  {"title": "Set up a simple portfolio", "description": "A free Contra profile or a simple Notion page — your samples, a short bio, and a way to contact you."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'freelance-writing');

update hustle_roadmap_phases set steps = '[
  {"title": "Decide your core services", "description": "Inbox management, scheduling, and light research is the easiest starting bundle."},
  {"title": "Pick your tools", "description": "Google Calendar for scheduling, Trello or Asana for tasks, Slack or WhatsApp for client communication."},
  {"title": "Write a one-page service sheet", "description": "Built in Canva or Google Docs — what you do, what it costs, and how clients get in touch."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'virtual-assistant');

update hustle_roadmap_phases set steps = '[
  {"title": "Get certified", "description": "QuickBooks ProAdvisor certification (free) or a Bench Bookkeeping course builds instant credibility."},
  {"title": "Set up your software", "description": "Pick one: QuickBooks Online, Wave (free), or Xero — and learn it well before pitching anyone."},
  {"title": "Write a simple pricing menu", "description": "Flat monthly rate by transaction volume is easiest to sell."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'bookkeeping-small-business');

update hustle_roadmap_phases set steps = '[
  {"title": "Build a focused portfolio", "description": "5-8 strong pieces on Behance and Dribbble beat 30 mediocre ones buried on your own site."},
  {"title": "Pick a design niche", "description": "Logos, social content, or pitch decks — pick one to lead with."},
  {"title": "Set your starting rates", "description": "Check 3 comparable freelancers on Behance before pricing yourself."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'freelance-graphic-design');

update hustle_roadmap_phases set steps = '[
  {"title": "Pick one narrow topic", "description": "The more specific, the easier it is to stand out early."},
  {"title": "Choose your primary platform", "description": "YouTube for long-form, TikTok or Instagram Reels for short-form — go where your format already lives."},
  {"title": "Post your first 5 pieces", "description": "Consistency beats production value at this stage."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'niche-content-channel');

update hustle_roadmap_phases set steps = '[
  {"title": "Define your one clear topic", "description": "A newsletter about everything is a newsletter about nothing."},
  {"title": "Pick a simple email platform", "description": "Substack and beehiiv are both free to start and have built-in monetization tools."},
  {"title": "Write your first 3 issues before launch", "description": "So you are not writing from zero the week you announce it."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'email-newsletter');

update hustle_roadmap_phases set steps = '[
  {"title": "Define your coaching outcome", "description": "Be specific about the result you help people get, not just the topic."},
  {"title": "Design a simple 4-6 week program", "description": "Build it out in a Google Doc or Notion page you can reuse with every client."},
  {"title": "Set an intro price for early clients", "description": "Lower barrier now, in exchange for testimonials."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'online-coaching');

update hustle_roadmap_phases set steps = '[
  {"title": "Pick 2-3 sourcing spots", "description": "Thrift stores, clearance sections, and liquidation listings near you."},
  {"title": "Choose your selling platform", "description": "eBay and Facebook Marketplace work almost everywhere — check the roadmap page above for platforms specific to your country."},
  {"title": "Learn to check resale value on the spot", "description": "Use eBay''s \"sold listings\" filter (not asking prices) to check real resale value before you buy."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'retail-arbitrage-reselling');

update hustle_roadmap_phases set steps = '[
  {"title": "Pick a print-on-demand partner", "description": "Printful, Printify, or Merch by Amazon — compare product range, print quality, and shipping times."},
  {"title": "Design your first 10 products", "description": "One consistent visual style is easier to market than a scattered mix."},
  {"title": "Set up your storefront", "description": "Etsy has built-in traffic; Shopify gives you more control and your own brand."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'print-on-demand-store');

update hustle_roadmap_phases set steps = '[
  {"title": "Refine your best product", "description": "Pick the one item you make best, not everything you can make."},
  {"title": "Take real product photos", "description": "Good photography matters more than almost anything else on Etsy."},
  {"title": "Write SEO-friendly listings", "description": "Titles and tags that match what buyers actually search on Etsy."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'handmade-etsy-shop');

update hustle_roadmap_phases set steps = '[
  {"title": "Decide your service area", "description": "A tight radius you can actually reach on short notice."},
  {"title": "Create listings on Rover and Wag", "description": "The two go-to apps pet owners actually search — plus a simple flyer for local vets and pet stores."},
  {"title": "Set your rates", "description": "Check 3 local competitors on Rover before pricing yourself."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'pet-sitting-dog-walking');

update hustle_roadmap_phases set steps = '[
  {"title": "Pick your service (cleaning or lawn care)", "description": "Start with one — you can add the other later."},
  {"title": "Get basic supplies/equipment", "description": "You likely already own most of what you need to start."},
  {"title": "Set your rates", "description": "Check 3 local competitors before pricing yourself."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'home-services-cleaning-lawn');

update hustle_roadmap_phases set steps = '[
  {"title": "Pick your template format", "description": "Notion, spreadsheets, or design templates — match your actual skill."},
  {"title": "Build your first flagship template", "description": "One polished product beats five rushed ones."},
  {"title": "Set up a simple storefront", "description": "Etsy has more built-in discovery; Gumroad is simpler if you already have an audience to sell to."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'digital-templates');

update hustle_roadmap_phases set steps = '[
  {"title": "Sign up for 2-3 platforms", "description": "Running multiple apps at once is what maximizes hourly pay — see the roadmap page above for platforms specific to your country."},
  {"title": "Learn peak-time patterns in your area", "description": "Knowing when demand spikes changes your earnings significantly."},
  {"title": "Set a weekly schedule", "description": "Treat it like a real shift, not random spare time."}
]'::jsonb
where phase_order = 1 and hustle_id = (select id from hustles where slug = 'delivery-rideshare-stacking');
