import { NextRequest, NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { getTodayDateString } from "@/lib/dates";
import { fetchHabitsWithStats } from "@/lib/habits";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const authError = checkAuth(req);
  if (authError) return authError;

  try {
    const dateParam = req.nextUrl.searchParams.get("date");
    const tzParam = req.nextUrl.searchParams.get("tz");
    const today =
      dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
        ? dateParam
        : getTodayDateString(tzParam ? Number(tzParam) : undefined);

    const data = await fetchHabitsWithStats(today);

    return NextResponse.json(
      {
        today: data.today,
        completedCount: data.completedCount,
        totalCount: data.totalCount,
        habits: data.habits.map((h) => ({
          id: h.id,
          name: h.name,
          emoji: h.emoji,
          color: h.color,
          doneToday: h.doneToday,
          streak: h.streak,
          last7: h.last7Days.map((d) => d.done),
        })),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load widget data";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
