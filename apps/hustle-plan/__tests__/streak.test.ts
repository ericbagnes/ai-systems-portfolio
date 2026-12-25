import { useStreakStore } from '@/state/streak-store';

function resetAt(iso: string) {
  jest.useFakeTimers().setSystemTime(new Date(iso));
  useStreakStore.setState({ currentStreak: 0, longestStreak: 0, lastActiveDate: null });
}
const activity = () => useStreakStore.getState().recordActivity();
const state = () => useStreakStore.getState();

afterEach(() => jest.useRealTimers());

test('first activity starts a streak of one', () => {
  resetAt('2026-06-01T12:00:00Z');
  activity();
  expect(state()).toMatchObject({ currentStreak: 1, longestStreak: 1, lastActiveDate: '2026-06-01' });
});

test('several activities on the same day count once', () => {
  resetAt('2026-06-01T12:00:00Z');
  activity(); activity(); activity();
  expect(state().currentStreak).toBe(1);
});

test('consecutive days extend the streak', () => {
  resetAt('2026-06-01T12:00:00Z'); activity();
  jest.setSystemTime(new Date('2026-06-02T12:00:00Z')); activity();
  jest.setSystemTime(new Date('2026-06-03T12:00:00Z')); activity();
  expect(state()).toMatchObject({ currentStreak: 3, longestStreak: 3 });
});

test('a gap of more than one day resets to one but keeps the longest', () => {
  resetAt('2026-06-01T12:00:00Z'); activity();
  jest.setSystemTime(new Date('2026-06-02T12:00:00Z')); activity();
  jest.setSystemTime(new Date('2026-06-05T12:00:00Z')); activity();
  expect(state()).toMatchObject({ currentStreak: 1, longestStreak: 2 });
});
