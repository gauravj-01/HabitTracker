import { NextRequest, NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { getTodayDateString } from "@/lib/dates";
import { fetchHabitsWithStats } from "@/lib/habits";
import { getSupabaseAdmin } from "@/lib/supabase";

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
    return NextResponse.json(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to load habits";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const authError = checkAuth(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const emoji = typeof body.emoji === "string" && body.emoji.trim() ? body.emoji.trim() : "✅";
    const color =
      typeof body.color === "string" && /^#[0-9a-fA-F]{6}$/.test(body.color)
        ? body.color
        : "#22c55e";

    if (!name) {
      return NextResponse.json({ error: "Habit name is required" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("habits")
      .insert({ name, emoji, color })
      .select("id, name, emoji, color, sort_order")
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create habit";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
