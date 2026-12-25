import { stepKey } from '@/state/progress-store';
import { RoadmapPhase } from '@/types/hustle';

export type PaceStatus = 'not_started' | 'on_track' | 'behind' | 'complete';

const MS_PER_DAY = 86_400_000;

/**
 * Parses a phase_timeframe string ("Week 1-2", "Month 1", "Month 2-3", "Month 4+") into the
 * expected-days-elapsed deadline (the upper bound of the range, in days). Falls back to 30
 * days for any shape we don't recognize — never throws on unexpected content.
 */
export function parseTimeframeToDays(timeframe: string): number {
  const weekMatch = timeframe.match(/Week\s+(\d+)(?:[-–](\d+))?/i);
  if (weekMatch) {
    const upper = weekMatch[2] ? parseInt(weekMatch[2], 10) : parseInt(weekMatch[1], 10);
    return upper * 7;
  }
  const monthMatch = timeframe.match(/Month\s+(\d+)(?:[-–](\d+))?/i);
  if (monthMatch) {
    const upper = monthMatch[2] ? parseInt(monthMatch[2], 10) : parseInt(monthMatch[1], 10);
    return upper * 30;
  }
  return 30;
}

export interface PaceResult {
  status: PaceStatus;
  daysSinceStart: number;
}

/**
 * Compares elapsed time since the plan was started against the roadmap's own phase
 * timeframes to decide whether the user is on track or has fallen behind their own plan.
 */
export function getPaceStatus(
  phases: RoadmapPhase[],
  completedKeys: string[],
  startedAt: number | undefined,
): PaceResult {
  const totalSteps = phases.reduce((sum, p) => sum + p.steps.length, 0);
  const daysSinceStart = startedAt ? (Date.now() - startedAt) / MS_PER_DAY : 0;

  if (totalSteps > 0 && completedKeys.length === totalSteps) {
    return { status: 'complete', daysSinceStart };
  }
  if (!startedAt) {
    return { status: 'not_started', daysSinceStart: 0 };
  }
  // A roadmap with no steps has nothing to finish, so it must never read as complete.
  if (totalSteps === 0) {
    return { status: 'not_started', daysSinceStart };
  }

  const orderedPhases = [...phases].sort((a, b) => a.phase_order - b.phase_order);
  const firstIncomplete = orderedPhases.find((phase) =>
    phase.steps.some((step) => !completedKeys.includes(stepKey(phase.phase_order, step.title))),
  );

  if (!firstIncomplete) {
    return { status: 'complete', daysSinceStart };
  }

  const deadlineDays = parseTimeframeToDays(firstIncomplete.phase_timeframe);
  if (daysSinceStart > deadlineDays) {
    return { status: 'behind', daysSinceStart };
  }
  return { status: completedKeys.length > 0 ? 'on_track' : 'not_started', daysSinceStart };
}
