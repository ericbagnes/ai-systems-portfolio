// Scoring + Claude selection logic for The Hustle Plan. Runs entirely server-side so the
// mobile app never holds matching weights or ANTHROPIC_API_KEY. See apps/hustle-plan/AGENTS.md.

import { createClient } from 'jsr:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const ANTHROPIC_API_KEY = Deno.env.get('ANTHROPIC_API_KEY');
const MOCK_LLM = Deno.env.get('MOCK_LLM') === '1' || Deno.env.get('MOCK_LLM') === 'true';
const MODEL = Deno.env.get('LLM_MODEL') ?? 'claude-sonnet-5';

interface QuizAnswers {
  interests: string[];
  strengths: string[];
  time_per_week: '<5' | '5-10' | '10-20' | '20+';
  budget: '0-50' | '51-500' | '501-2000' | '2000+';
  tools_owned: string[];
  leverage: {
    network_size: 'small' | 'medium' | 'large';
    has_audience: 'yes' | 'no';
    assets: string[];
  };
  location_type: 'urban' | 'suburban' | 'rural';
  remote_preference: 'remote_only' | 'remote_preferred' | 'local_ok';
  age_range: '13-17' | '18-24' | '25-34' | '35-44' | '45-54' | '55+';
  work_experience: string[];
  risk_tolerance: 'low' | 'medium' | 'high';
  time_horizon: 'need_income_fast' | 'build_steadily' | 'long_term_scale';
  country: string; // ISO 3166-1 alpha-2, or 'OTHER' if not in the curated regional_trends set
}

interface HustleRow {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: string;
  startup_cost_range: string;
  income_range: string;
  startup_cost_tier: number;
  time_commitment_tier: number;
  risk_tier: number;
  income_speed_tier: number;
  location_dependency: 'remote' | 'local' | 'hybrid';
  age_min: number;
  primary_tags: string[];
  secondary_tags: string[];
  leverage_tags: string[];
  tools_required: string[];
}

interface FitBreakdown {
  skillInterestFit: number;
  resourceFit: number;
  leverageFit: number;
  regionalFit: number;
  regionalKnown: boolean;
  matchedSkillTags: string[]; // interests + strengths + work_experience overlap
  matchedLeverageTags: string[];
}

interface ScoredHustle {
  hustle: HustleRow;
  score: number;
  breakdown: FitBreakdown;
}

// ============================================================================
// Answer -> tier mapping
// ============================================================================

const TIME_TIER: Record<QuizAnswers['time_per_week'], number> = { '<5': 0, '5-10': 1, '10-20': 2, '20+': 3 };
const BUDGET_TIER: Record<QuizAnswers['budget'], number> = { '0-50': 0, '51-500': 1, '501-2000': 2, '2000+': 3 };
const RISK_TIER: Record<QuizAnswers['risk_tolerance'], number> = { low: 0, medium: 1, high: 2 };
const HORIZON_TIER: Record<QuizAnswers['time_horizon'], number> = {
  need_income_fast: 0,
  build_steadily: 1,
  long_term_scale: 2,
};
// Conservative (lowest plausible) age per bracket, used only for the age_min hard gate.
const AGE_FLOOR: Record<QuizAnswers['age_range'], number> = {
  '13-17': 13,
  '18-24': 18,
  '25-34': 25,
  '35-44': 35,
  '45-54': 45,
  '55+': 55,
};

// ============================================================================
// Fit functions
// ============================================================================

function numericFit(userTier: number, hustleTier: number, maxTier: number): number {
  return 1 - Math.abs(userTier - hustleTier) / maxTier;
}

function tagFit(userTags: string[], primaryTags: string[], secondaryTags: string[]): number {
  const denominator = 2 * primaryTags.length + secondaryTags.length;
  if (denominator === 0) return 0;
  const primaryHits = primaryTags.filter((t) => userTags.includes(t)).length;
  const secondaryHits = secondaryTags.filter((t) => userTags.includes(t)).length;
  const numerator = 2 * primaryHits + secondaryHits;
  return Math.min(1, numerator / denominator);
}

function intersect(userTags: string[], hustleTags: string[]): string[] {
  return hustleTags.filter((t) => userTags.includes(t));
}

function toolsFit(userTools: string[], toolsRequired: string[]): number {
  if (toolsRequired.length === 0) return 1;
  const hits = toolsRequired.filter((t) => userTools.includes(t)).length;
  return Math.min(1, hits / toolsRequired.length);
}

function locationFit(hustle: HustleRow, answers: QuizAnswers): number {
  if (hustle.location_dependency === 'remote') return 1;
  if (answers.remote_preference === 'remote_only') return 0.3;
  if (answers.remote_preference === 'remote_preferred') return 0.7;
  return 1; // local_ok
}

// Neutral fit for (country, hustle) pairs with no curated regional_trends row — missing
// coverage never penalizes a hustle, it just forfeits the regional boost/penalty.
const NEUTRAL_REGIONAL_FIT = 0.5;

function regionalFit(hustle: HustleRow, regionalTrendMap: Map<string, number>): number {
  const weight = regionalTrendMap.get(hustle.id);
  return weight === undefined ? NEUTRAL_REGIONAL_FIT : weight / 100;
}

function passesHardGates(hustle: HustleRow, answers: QuizAnswers): boolean {
  if (AGE_FLOOR[answers.age_range] < hustle.age_min) return false;
  const userBudgetTier = BUDGET_TIER[answers.budget];
  if (hustle.startup_cost_tier - userBudgetTier > 1) return false;
  return true;
}

function scoreHustle(
  hustle: HustleRow,
  answers: QuizAnswers,
  regionalTrendMap: Map<string, number>,
): { score: number; breakdown: FitBreakdown } {
  const userSkillInterestTags = [...answers.interests, ...answers.strengths, ...answers.work_experience];
  const skillInterestFit = tagFit(userSkillInterestTags, hustle.primary_tags, hustle.secondary_tags);
  const matchedSkillTags = intersect(userSkillInterestTags, [...hustle.primary_tags, ...hustle.secondary_tags]);

  const costFit = numericFit(BUDGET_TIER[answers.budget], hustle.startup_cost_tier, 3);
  const timeFit = numericFit(TIME_TIER[answers.time_per_week], hustle.time_commitment_tier, 3);
  const toolsFitScore = toolsFit(answers.tools_owned, hustle.tools_required);
  const resourceFit = (costFit + timeFit + toolsFitScore) / 3;

  const userLeverageTags =
    answers.leverage.has_audience === 'yes'
      ? [...answers.leverage.assets, 'existing_audience']
      : answers.leverage.assets;
  const leverageFit = tagFit(userLeverageTags, hustle.leverage_tags, []);
  const matchedLeverageTags = intersect(userLeverageTags, hustle.leverage_tags);

  const riskFit = numericFit(RISK_TIER[answers.risk_tolerance], hustle.risk_tier, 2);
  const timeHorizonFit = numericFit(HORIZON_TIER[answers.time_horizon], hustle.income_speed_tier, 2);
  const locFit = locationFit(hustle, answers);
  const regFit = regionalFit(hustle, regionalTrendMap);
  const regionalKnown = regionalTrendMap.has(hustle.id);

  const score =
    0.28 * skillInterestFit +
    0.22 * resourceFit +
    0.13 * leverageFit +
    0.13 * riskFit +
    0.09 * timeHorizonFit +
    0.05 * locFit +
    0.1 * regFit;

  return {
    score,
    breakdown: {
      skillInterestFit,
      resourceFit,
      leverageFit,
      regionalFit: regFit,
      regionalKnown,
      matchedSkillTags,
      matchedLeverageTags,
    },
  };
}

function buildShortlist(
  hustles: HustleRow[],
  answers: QuizAnswers,
  regionalTrendMap: Map<string, number>,
): ScoredHustle[] {
  const eligible = hustles.filter((h) => passesHardGates(h, answers));
  const pool = eligible.length > 0 ? eligible : hustles; // never return an empty shortlist
  const scored = pool
    .map((hustle) => {
      const { score, breakdown } = scoreHustle(hustle, answers, regionalTrendMap);
      return { hustle, score, breakdown };
    })
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, 3);
}

// ============================================================================
// Personalized rationale — the free workaround for real Claude calls (MOCK_LLM stays on).
// Composes a rationale from a template bank, but the *content* it slots in is real: the
// user's own matched tags, budget, time, and country — not a generic sentence. Also the
// live-call fallback if the Anthropic call errors after retry.
// ============================================================================

const TAG_LABELS: Record<string, string> = {
  writing_content: 'writing & storytelling',
  design_visual: 'design & visual art',
  tech_building: 'building tech',
  teaching_coaching: 'teaching & coaching',
  fitness_wellness: 'fitness & wellness',
  food_cooking: 'food & cooking',
  fashion_style: 'fashion & style',
  organizing_admin: 'organizing & systems',
  sales_persuasion: 'sales & persuasion',
  animals_pets: 'animals & pets',
  outdoors_manual: 'hands-on outdoor work',
  numbers_finance: 'numbers & finance',
  photography: 'photography',
  music_audio: 'music & audio',
  gaming: 'gaming culture',
  travel: 'travel',
  beauty_selfcare: 'beauty & self-care',
  diy_making: 'making things',
  cars_mechanics: 'cars & mechanics',
  gardening: 'gardening',
  reading_research: 'research & reading',
  performing_speaking: 'performing & public speaking',
  volunteering_causes: 'causes you care about',
  money_game: 'investing',
  communication: 'communication',
  sales: 'sales',
  organization: 'organization',
  creativity: 'creativity',
  technical_skills: 'technical skills',
  people_skills: 'reading people',
  discipline: 'discipline',
  problem_solving: 'problem solving',
  attention_to_detail: 'attention to detail',
  physical_stamina: 'physical stamina',
  leadership: 'leading others',
  negotiation: 'negotiating',
  financial_literacy: 'managing money',
  adaptability: 'adapting fast',
  multitasking: 'juggling multiple things',
  networking_skill: 'networking',
  time_management: 'staying on schedule',
  resilience: 'bouncing back from setbacks',
  research_skill: 'research',
  confident_speaker: 'public speaking',
  retail: 'retail experience',
  food_service: 'food service experience',
  office_admin: 'office/admin experience',
  customer_service: 'customer service experience',
  skilled_trade: 'trade experience',
  healthcare: 'healthcare experience',
  education: 'teaching experience',
  tech_it: 'tech experience',
  hospitality: 'hospitality experience',
  warehouse_logistics: 'logistics experience',
  creative_media: 'creative/media experience',
  finance_accounting: 'finance experience',
  freelance_gig_work: 'freelance experience',
  car: 'your car',
  storage_space: 'your storage space',
  camera_equipment: 'your camera gear',
  existing_audience: 'your existing audience',
  industry_contacts: 'your industry contacts',
  spare_room: 'your spare room',
  printer: 'your printer',
  drawing_tablet: 'your drawing tablet',
  microphone_audio: 'your audio gear',
  sewing_machine: 'your sewing machine',
  cleaning_equipment: 'your cleaning equipment',
  truck_or_van: 'your truck/van',
  home_office_setup: 'your home office',
  savings_capital: 'your savings',
  certifications: 'your certification',
  mentor_or_partner: 'your mentor/partner',
  email_list: 'your email list',
  website_domain: 'your website',
  portfolio_of_work: 'your portfolio',
};

const COUNTRY_NAMES: Record<string, string> = {
  US: 'the US',
  PH: 'the Philippines',
  GB: 'the UK',
  CA: 'Canada',
  AU: 'Australia',
  IN: 'India',
};

const BUDGET_LABELS: Record<QuizAnswers['budget'], string> = {
  '0-50': 'next to nothing',
  '51-500': 'a modest budget',
  '501-2000': 'real startup capital',
  '2000+': 'serious capital',
};

const TIME_LABELS: Record<QuizAnswers['time_per_week'], string> = {
  '<5': 'a few spare hours a week',
  '5-10': '5-10 hours a week',
  '10-20': '10-20 hours a week',
  '20+': 'a serious weekly commitment',
};

function joinTags(tags: string[]): string {
  const labels = tags.map((t) => TAG_LABELS[t] ?? t).slice(0, 2);
  return labels.length === 2 ? `${labels[0]} and ${labels[1]}` : labels[0];
}

function pick<T>(options: T[]): T {
  return options[Math.floor(Math.random() * options.length)];
}

function buildPersonalizedRationale(top: ScoredHustle, answers: QuizAnswers): string {
  const { hustle, breakdown } = top;
  const sentences: string[] = [];

  if (breakdown.matchedSkillTags.length > 0) {
    const tags = joinTags(breakdown.matchedSkillTags);
    sentences.push(
      pick([
        `Your interest in ${tags} lines up directly with what this needs.`,
        `You already lead with ${tags} — that's not a coincidence here.`,
        `That's exactly the kind of edge this hustle rewards — you already lead with ${tags}.`,
      ]),
    );
  } else {
    sentences.push(`This scored highest across everything you told us — a genuinely well-rounded fit.`);
  }

  if (breakdown.matchedLeverageTags.length > 0) {
    sentences.push(
      pick([
        `And you've already got ${joinTags(breakdown.matchedLeverageTags)} working in your favor.`,
        `Plus ${joinTags(breakdown.matchedLeverageTags)} gives you a real head start most people don't have.`,
      ]),
    );
  } else if (breakdown.regionalKnown && COUNTRY_NAMES[answers.country]) {
    sentences.push(
      pick([
        `It's genuinely trending as a hustle in ${COUNTRY_NAMES[answers.country]} right now.`,
        `Demand for this is real where you are, in ${COUNTRY_NAMES[answers.country]}.`,
      ]),
    );
  }

  sentences.push(
    pick([
      `It fits ${TIME_LABELS[answers.time_per_week]} and ${BUDGET_LABELS[answers.budget]} — no excuse to wait.`,
      `You can start this with ${BUDGET_LABELS[answers.budget]} and ${TIME_LABELS[answers.time_per_week]}, starting now.`,
    ]),
  );

  sentences.push(
    pick([
      'This is real — the only thing left is to start.',
      "Stop scrolling for the 'perfect' idea. This is it. Go.",
      'You asked where to push. This is where.',
    ]),
  );

  return sentences.join(' ');
}

function confidenceFromScore(score: number): 'low' | 'medium' | 'high' {
  if (score >= 0.75) return 'high';
  if (score >= 0.55) return 'medium';
  return 'low';
}

function buildMockResult(shortlist: ScoredHustle[], answers: QuizAnswers) {
  const top = shortlist[0];
  return {
    chosen_hustle_id: top.hustle.id,
    rationale: buildPersonalizedRationale(top, answers),
    confidence: confidenceFromScore(top.score),
    mock: true,
  };
}

// ============================================================================
// Claude call — forced tool-use, single call
// ============================================================================

async function callClaude(answers: QuizAnswers, shortlist: ScoredHustle[]) {
  const shortlistIds = shortlist.map((s) => s.hustle.id);

  const body = {
    model: MODEL,
    max_tokens: 512,
    tools: [
      {
        name: 'select_hustle',
        description: 'Choose the single best-fit hustle from the given shortlist for this user.',
        input_schema: {
          type: 'object',
          properties: {
            chosen_hustle_id: { type: 'string', enum: shortlistIds },
            rationale: {
              type: 'string',
              description: '2-4 sentences, second person, references specific quiz answers.',
            },
            confidence: { type: 'string', enum: ['low', 'medium', 'high'] },
          },
          required: ['chosen_hustle_id', 'rationale', 'confidence'],
        },
      },
    ],
    tool_choice: { type: 'tool', name: 'select_hustle' },
    messages: [
      {
        role: 'user',
        content: `Quiz answers:\n${JSON.stringify(answers, null, 2)}\n\nShortlist (choose exactly one, do not invent a hustle or roadmap step not in this list):\n${JSON.stringify(
          shortlist.map((s) => ({
            id: s.hustle.id,
            name: s.hustle.name,
            tagline: s.hustle.tagline,
            fit_score: Math.round(s.score * 100),
          })),
          null,
          2,
        )}`,
      },
    ],
  };

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Anthropic API error: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  const toolUse = data.content?.find((block: { type: string }) => block.type === 'tool_use');
  if (!toolUse) throw new Error('No tool_use block in Claude response');

  return {
    chosen_hustle_id: toolUse.input.chosen_hustle_id,
    rationale: toolUse.input.rationale,
    confidence: toolUse.input.confidence,
    mock: false,
  };
}

async function callClaudeWithRetry(answers: QuizAnswers, shortlist: ScoredHustle[]) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await callClaude(answers, shortlist);
    } catch (err) {
      if (attempt === 1) {
        console.error('recommend-hustle: Claude call failed after retry, falling back to mock', err);
        return buildMockResult(shortlist, answers);
      }
    }
  }
  return buildMockResult(shortlist, answers); // unreachable, satisfies TS control flow
}

// ============================================================================
// HTTP handler
// ============================================================================

// The mobile app also ships a web build (see app.json), so browser requests hit this
// function directly — Supabase Edge Functions send no CORS headers by default.
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...CORS_HEADERS },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'POST only' }, 405);
  }

  let answers: QuizAnswers;
  try {
    const body = await req.json();
    answers = body.answers;
    if (!answers) throw new Error('missing answers');
  } catch {
    return jsonResponse({ error: 'Invalid request body, expected { answers: QuizAnswers }' }, 400);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: hustles, error } = await supabase.from('hustles').select('*').eq('is_active', true);

  if (error || !hustles || hustles.length === 0) {
    return jsonResponse({ error: 'Failed to load hustle catalog', details: error?.message }, 500);
  }

  let regionalTrendMap = new Map<string, number>();
  if (answers.country && answers.country !== 'OTHER') {
    const { data: trends } = await supabase
      .from('regional_trends')
      .select('hustle_id, trend_weight')
      .eq('country_code', answers.country);
    if (trends) {
      regionalTrendMap = new Map(trends.map((t: { hustle_id: string; trend_weight: number }) => [t.hustle_id, t.trend_weight]));
    }
  }

  const shortlist = buildShortlist(hustles as HustleRow[], answers, regionalTrendMap);

  const result =
    MOCK_LLM || !ANTHROPIC_API_KEY
      ? buildMockResult(shortlist, answers)
      : await callClaudeWithRetry(answers, shortlist);

  return jsonResponse({
    shortlist: shortlist.map((s) => ({
      hustle_id: s.hustle.id,
      name: s.hustle.name,
      tagline: s.hustle.tagline,
      category: s.hustle.category,
      startup_cost_range: s.hustle.startup_cost_range,
      income_range: s.hustle.income_range,
      score: Math.round(s.score * 100),
    })),
    ...result,
  });
});
