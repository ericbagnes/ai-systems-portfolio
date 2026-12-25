import { getPaceStatus, parseTimeframeToDays } from '@/lib/pace';
import { stepKey } from '@/state/progress-store';
import type { RoadmapPhase } from '@/types/hustle';

const DAY = 86_400_000;
const NOW = new Date('2026-06-01T12:00:00Z').getTime();

const phase = (order: number, timeframe: string, titles: string[]): RoadmapPhase => ({
  phase_order: order,
  phase_title: `Phase ${order}`,
  phase_timeframe: timeframe,
  steps: titles.map((title) => ({ title } as RoadmapPhase['steps'][number])),
});

const phases = [phase(1, 'Week 1-2', ['a', 'b']), phase(2, 'Month 2-3', ['c'])];
const done = (...pairs: [number, string][]) => pairs.map(([o, t]) => stepKey(o, t));

beforeEach(() => jest.spyOn(Date, 'now').mockReturnValue(NOW));
afterEach(() => jest.restoreAllMocks());

describe('parseTimeframeToDays', () => {
  test.each([
    ['Week 1-2', 14], ['Week 3', 21], ['week 4–6', 42], ['Month 1', 30], ['Month 2-3', 90], ['Month 4+', 120],
  ])('%s -> %i days', (text, days) => expect(parseTimeframeToDays(text)).toBe(days));

  test.each(['', 'soon', 'Quarter 1', '???'])('falls back to 30 for unrecognized "%s", never throws', (text) => {
    expect(parseTimeframeToDays(text)).toBe(30);
  });
});

describe('getPaceStatus', () => {
  test('not started when there is no start time', () => {
    expect(getPaceStatus(phases, [], undefined)).toEqual({ status: 'not_started', daysSinceStart: 0 });
  });

  test('on track inside the first phase window once a step is done', () => {
    const r = getPaceStatus(phases, done([1, 'a']), NOW - 5 * DAY);
    expect(r.status).toBe('on_track');
    expect(r.daysSinceStart).toBeCloseTo(5);
  });

  test('started but nothing done yet is not_started, not behind, inside the window', () => {
    expect(getPaceStatus(phases, [], NOW - 3 * DAY).status).toBe('not_started');
  });

  test('behind once the first incomplete phase deadline passes', () => {
    expect(getPaceStatus(phases, done([1, 'a']), NOW - 15 * DAY).status).toBe('behind');
  });

  test('exactly on the deadline day is still on track', () => {
    expect(getPaceStatus(phases, done([1, 'a']), NOW - 14 * DAY).status).toBe('on_track');
  });

  test('judged against the first INCOMPLETE phase, using phase_order not array order', () => {
    const shuffled = [phases[1], phases[0]];
    const finishedPhaseOne = done([1, 'a'], [1, 'b']);
    expect(getPaceStatus(shuffled, finishedPhaseOne, NOW - 60 * DAY).status).toBe('on_track'); // phase 2 gives 90 days
    expect(getPaceStatus(shuffled, finishedPhaseOne, NOW - 91 * DAY).status).toBe('behind');
  });

  test('complete when every step is done, even long after the deadline', () => {
    const all = done([1, 'a'], [1, 'b'], [2, 'c']);
    expect(getPaceStatus(phases, all, NOW - 400 * DAY).status).toBe('complete');
  });

  test('a roadmap with no steps is never reported complete', () => {
    expect(getPaceStatus([], [], NOW - DAY).status).not.toBe('complete');
  });

  test('step keys from another phase do not count as progress for this one', () => {
    expect(getPaceStatus(phases, done([2, 'a']), NOW - 15 * DAY).status).toBe('behind');
  });
});
