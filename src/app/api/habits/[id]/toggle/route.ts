import { NextRequest, NextResponse } from "next/server";
import { checkAuth } from "@/lib/auth";
import { getTodayDateString } from "@/lib/dates";
import { getSupabaseAdmin } from "@/lib/supabase";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = checkAuth(req);
  if (authError) return authError;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const logDate =
      typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date)
        ? body.date
        : getTodayDateString();

    const supabase = getSupabaseAdmin();

    const { data: existing, error: selectError } = await supabase
      .from("habit_logs")
      .select("id")
      .eq("habit_id", id)
      .eq("log_date", logDate)
      .maybeSingle();

    if (selectError) throw selectError;

    if (existing) {
      const { error: deleteError } = await supabase
        .from("habit_logs")
        .delete()
        .eq("id", existing.id);
      if (deleteError) throw deleteError;
      return NextResponse.json({ habitId: id, date: logDate, done: false });
    } else {
      const { error: insertError } = await supabase
        .from("habit_logs")
        .insert({ habit_id: id, log_date: logDate });
      if (insertError) throw insertError;
      return NextResponse.json({ habitId: id, date: logDate, done: true });
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to toggle habit";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
