// Fetches real, currently-open remote gig postings for the handful of hustles that are
// genuinely "labor someone hires you for" (freelance/service, remote) rather than a business
// you build (content/ecommerce/digital-product) or local work a job board can't verify. See
// apps/hustle-plan/AGENTS.md for which hustle slugs are eligible and why.
//
// Both upstream sources are free, public, unauthenticated JSON APIs — no API key, no per-call
// cost, matching the product owner's "no additional cost" requirement. Runs server-side (not
// client-side) so every device isn't hitting these public feeds directly, and so upstream shape
// changes get fixed in one place.

interface Gig {
  title: string;
  company: string;
  url: string;
  source: 'RemoteOK' | 'Remotive';
  postedAt: string | null;
}

// Only hustles where "here's a real open posting for this" is an honest claim — i.e. remote,
// labor-for-hire service work. Content/ecommerce/digital-product/local hustles are deliberately
// excluded: those are businesses to start or local work a remote job board can't verify, not
// jobs to apply for. Keep this list in sync with the `hustles` table (supabase/migrations/0001_init.sql).
//
// Multiple keywords per hustle, matched strictly against the posting TITLE only (not tags or
// company name, both of which produced false positives like "Business Development
// Representative" matching a loose "freelance" substring check in an earlier version of this
// function) — a title has to actually contain one of these phrases to count as a real match.
const HUSTLE_TITLE_KEYWORDS: Record<string, string[]> = {
  'freelance-writing': ['writer', 'copywriter', 'copywriting', 'content writer'],
  'virtual-assistant': ['virtual assistant', 'executive assistant', 'admin assistant', 'administrative assistant'],
  'bookkeeping-small-business': ['bookkeeper', 'bookkeeping'],
  'freelance-graphic-design': ['graphic designer', 'graphic design'],
};

function titleMatches(title: string, keywords: string[]): boolean {
  const lower = title.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

async function fetchRemoteOK(keywords: string[]): Promise<Gig[]> {
  const res = await fetch('https://remoteok.com/api', {
    headers: { 'User-Agent': 'TheHustlePlan/1.0 (gig discovery feature)' },
  });
  if (!res.ok) return [];
  const rows = await res.json();
  return (Array.isArray(rows) ? rows : [])
    .filter((r) => r && typeof r.position === 'string' && titleMatches(r.position, keywords))
    .slice(0, 6)
    .map((r) => ({
      title: r.position,
      company: r.company ?? 'Unknown company',
      url: r.url ?? (r.id ? `https://remoteok.com/remote-jobs/${r.id}` : 'https://remoteok.com'),
      source: 'RemoteOK' as const,
      postedAt: r.date ?? null,
    }));
}

async function fetchRemotive(keywords: string[]): Promise<Gig[]> {
  // Remotive's own `search` param is fuzzy/OR-ish and returns tangential results on its own
  // (e.g. searching "freelance writer" surfaced "Data Labeling Specialist") — it only narrows
  // the upstream page size here; titleMatches() below is what actually enforces relevance.
  const res = await fetch(`https://remotive.com/api/remote-jobs?search=${encodeURIComponent(keywords[0])}&limit=20`, {
    headers: { 'User-Agent': 'TheHustlePlan/1.0 (gig discovery feature)' },
  });
  if (!res.ok) return [];
  const body = await res.json();
  const jobs = Array.isArray(body?.jobs) ? body.jobs : [];
  return jobs
    .filter((j: Record<string, unknown>) => titleMatches(String(j.title ?? ''), keywords))
    .slice(0, 6)
    .map((j: Record<string, unknown>) => ({
      title: String(j.title ?? ''),
      company: String(j.company_name ?? 'Unknown company'),
      url: String(j.url ?? 'https://remotive.com'),
      source: 'Remotive' as const,
      postedAt: (j.publication_date as string) ?? null,
    }));
}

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

  let slug: string;
  try {
    const body = await req.json();
    slug = body.slug;
    if (!slug) throw new Error('missing slug');
  } catch {
    return jsonResponse({ error: 'Invalid request body, expected { slug: string }' }, 400);
  }

  const keywords = HUSTLE_TITLE_KEYWORDS[slug];
  if (!keywords) {
    // Not an eligible hustle (business-to-build or local-only) — empty list, not an error.
    return jsonResponse({ gigs: [] });
  }

  const [remoteOk, remotive] = await Promise.allSettled([fetchRemoteOK(keywords), fetchRemotive(keywords)]);
  const gigs = [
    ...(remoteOk.status === 'fulfilled' ? remoteOk.value : []),
    ...(remotive.status === 'fulfilled' ? remotive.value : []),
  ].slice(0, 8);

  return jsonResponse({ gigs });
});
