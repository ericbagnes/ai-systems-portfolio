import { PaceStatus } from '@/lib/pace';

// 'complete' has no bank entry — the achievement modal owns that moment instead.
const MESSAGES: Record<Exclude<PaceStatus, 'complete'>, string[]> = {
  not_started: [
    'Day one. Every plan on this app started exactly where you are right now — pick your first step and go.',
    "You picked this hustle for a reason. Stop reading, start doing.",
    "The roadmap doesn't move on its own. You do. First step, right now.",
  ],
  on_track: [
    "You're moving. Keep the streak alive.",
    "This is what momentum looks like. Don't stop now.",
    "Good. Next step's waiting.",
    "You're doing the thing most people only talk about. Keep going.",
  ],
  behind: [
    "Real talk — you're behind schedule and the roadmap doesn't wait. Nobody's handing you this. Get back in it.",
    "It's been a while. The plan didn't get harder — you just stopped showing up. Fix that today.",
    "You asked for a push. Here it is: you're behind. Pick one step and do it right now.",
    "Excuses don't finish roadmaps. Steps do. You know which one's next.",
  ],
};

// 'behind' gets a sharper variant depending on whether a Vision Board is set — when it is,
// point straight at it (the strongest reminder this app has); when it isn't, the accountability
// push doubles as the nudge to go set one.
const BEHIND_WITH_VISION_BOARD = [
  "Look at your Vision Board. That's not decoration — that's the reason. You're behind. Go.",
  "You already showed yourself why this matters. Go look at it, then go do the next step.",
  "That Vision Board didn't set itself for nothing. Get back in it.",
];

const BEHIND_WITHOUT_VISION_BOARD = [
  "You're behind, and you haven't even set a Vision Board yet. Give yourself a reason to see this through — set one, then get to work.",
  "Real talk — you're behind schedule. Set your Vision Board so you actually remember why you started, then pick a step and do it.",
];

export function getMotivationMessage(
  status: Exclude<PaceStatus, 'complete'>,
  daysSinceStart: number,
  hasVisionBoard = false,
): string {
  const bank =
    status === 'behind' ? (hasVisionBoard ? BEHIND_WITH_VISION_BOARD : BEHIND_WITHOUT_VISION_BOARD) : MESSAGES[status];
  const index = Math.floor(Math.max(0, daysSinceStart)) % bank.length;
  return bank[index];
}
