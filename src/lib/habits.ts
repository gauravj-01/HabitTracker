import { getSupabaseAdmin } from "./supabase";
import { calculateStreak, getLastNDates } from "./dates";

export interface HabitWithStats {
  id: string;
  name: string;
  emoji: string;
  color: string;
  sort_order: number;
  doneToday: boolean;
  streak: number;
  last7Days: { date: string; done: boolean }[];
}

export async function fetchHabitsWithStats(todayStr: string): Promise<{
  today: string;
  completedCount: number;
  totalCount: number;
  habits: HabitWithStats[];
}> {
  const supabase = getSupabaseAdmin();

  const { data: habits, error: habitsError } = await supabase
    .from("habits")
    .select("id, name, emoji, color, sort_order, created_at")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (habitsError) throw habitsError;

  const last60Dates = getLastNDates(todayStr, 60);
  const earliestDate = last60Dates[0];

  const { data: logs, error: logsError } = await supabase
    .from("habit_logs")
    .select("habit_id, log_date")
    .gte("log_date", earliestDate);

  if (logsError) throw logsError;

  const logsByHabit = new Map<string, Set<string>>();
  for (const log of logs ?? []) {
    let set = logsByHabit.get(log.habit_id);
    if (!set) {
      set = new Set<string>();
      logsByHabit.set(log.habit_id, set);
    }
    set.add(log.log_date);
  }

  const last7 = getLastNDates(todayStr, 7);

  const enriched: HabitWithStats[] = (habits ?? []).map((h) => {
    const dates = logsByHabit.get(h.id) ?? new Set<string>();
    return {
      id: h.id,
      name: h.name,
      emoji: h.emoji,
      color: h.color,
      sort_order: h.sort_order,
      doneToday: dates.has(todayStr),
      streak: calculateStreak(dates, todayStr),
      last7Days: last7.map((d) => ({ date: d, done: dates.has(d) })),
    };
  });

  const completedCount = enriched.filter((h) => h.doneToday).length;

  return {
    today: todayStr,
    completedCount,
    totalCount: enriched.length,
    habits: enriched,
  };
}
