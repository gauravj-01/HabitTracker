export function getTodayDateString(tzOffsetMinutes?: number): string {
  const now = new Date();
  if (typeof tzOffsetMinutes === "number" && !Number.isNaN(tzOffsetMinutes)) {
    const shifted = new Date(now.getTime() - tzOffsetMinutes * 60_000);
    return shifted.toISOString().slice(0, 10);
  }
  return now.toISOString().slice(0, 10);
}

export function getLastNDates(todayStr: string, n: number): string[] {
  const [y, m, d] = todayStr.split("-").map(Number);
  const dates: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(y, m - 1, d - i));
    dates.push(dt.toISOString().slice(0, 10));
  }
  return dates;
}

export function calculateStreak(logDates: Set<string>, todayStr: string): number {
  const [y, m, d] = todayStr.split("-").map(Number);
  let streak = 0;
  let offset = 0;

  // If not done today yet, check if streak is still alive from yesterday
  if (!logDates.has(todayStr)) {
    offset = 1;
  }

  while (true) {
    const dt = new Date(Date.UTC(y, m - 1, d - offset));
    const key = dt.toISOString().slice(0, 10);
    if (logDates.has(key)) {
      streak++;
      offset++;
    } else {
      break;
    }
  }

  return streak;
}
