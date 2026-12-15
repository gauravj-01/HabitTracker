"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Flame, Plus, Smartphone, Trash2, X, Lock } from "lucide-react";

interface Habit {
  id: string;
  name: string;
  emoji: string;
  color: string;
  doneToday: boolean;
  streak: number;
  last7Days: { date: string; done: boolean }[];
}

const PRESET_EMOJIS = ["💪", "💧", "📚", "🧘", "🏃", "✍️", "🥗", "😴", "💻", "✅"];
const PRESET_COLORS = [
  "#22c55e",
  "#3b82f6",
  "#f59e0b",
  "#ec4899",
  "#a855f7",
  "#06b6d4",
  "#ef4444",
];

function getLocalDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function HomePage() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [token, setToken] = useState("");
  const [tokenInput, setTokenInput] = useState("");

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmoji, setNewEmoji] = useState("💪");
  const [newColor, setNewColor] = useState("#22c55e");
  const [submitting, setSubmitting] = useState(false);

  const [showWidgetInfo, setShowWidgetInfo] = useState(false);

  const today = getLocalDateStr();

  const authHeaders = useCallback(
    (activeToken?: string): HeadersInit => {
      const t = activeToken ?? token;
      return t ? { "x-api-key": t } : {};
    },
    [token]
  );

  const loadHabits = useCallback(
    async (activeToken?: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/habits?date=${today}`, {
          headers: authHeaders(activeToken),
        });
        if (res.status === 401) {
          setNeedsAuth(true);
          setLoading(false);
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load habits");
        setNeedsAuth(false);
        setHabits(data.habits ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
      }
    },
    [today, authHeaders]
  );

  useEffect(() => {
    const saved = localStorage.getItem("habit_api_token") || "";
    setToken(saved);
    loadHabits(saved);
  }, [loadHabits]);

  const handleSaveToken = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim();
    localStorage.setItem("habit_api_token", cleaned);
    setToken(cleaned);
    loadHabits(cleaned);
  };

  const handleToggle = async (habitId: string) => {
    // Optimistic update
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const nextDone = !h.doneToday;
        const updated7 = h.last7Days.map((d, idx) =>
          idx === h.last7Days.length - 1 ? { ...d, done: nextDone } : d
        );
        return {
          ...h,
          doneToday: nextDone,
          streak: nextDone ? h.streak + 1 : Math.max(0, h.streak - 1),
          last7Days: updated7,
        };
      })
    );

    try {
      const res = await fetch(`/api/habits/${habitId}/toggle`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({ date: today }),
      });
      if (!res.ok) throw new Error("Failed to toggle");
      // Refresh to get exact streak from DB
      await loadHabits();
    } catch {
      await loadHabits();
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/habits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
        },
        body: JSON.stringify({
          name: newName.trim(),
          emoji: newEmoji,
          color: newColor,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create habit");
      }
      setNewName("");
      setShowAdd(false);
      await loadHabits();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create habit");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    try {
      await fetch(`/api/habits/${habitId}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
    } catch {
      await loadHabits();
    }
  };

  const completedCount = habits.filter((h) => h.doneToday).length;
  const totalCount = habits.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const formattedDate = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  const origin = typeof window !== "undefined" ? window.location.origin : "https://your-app.vercel.app";
  const widgetUrl = `${origin}/api/widget${token ? `?token=${encodeURIComponent(token)}` : ""}`;

  if (needsAuth) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5">
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6">
          <div className="mb-4 flex items-center gap-2 text-emerald-400">
            <Lock className="h-5 w-5" />
            <h1 className="text-lg font-semibold text-white">Enter Passcode</h1>
          </div>
          <p className="mb-4 text-sm text-zinc-400">
            This tracker is protected by <code className="text-zinc-200">API_SECRET</code>.
          </p>
          <form onSubmit={handleSaveToken} className="space-y-3">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Your API_SECRET"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              autoFocus
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-semibold text-zinc-950 transition active:scale-[0.99]"
            >
              Unlock
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-md px-4 pb-24 pt-8">
      {/* Header */}
      <header className="mb-6 flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
            {formattedDate}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-white">Habits</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowWidgetInfo(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:text-white active:scale-95"
            title="iPhone Widget Setup"
          >
            <Smartphone className="h-4 w-4" />
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="flex h-10 items-center gap-1.5 rounded-full bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 active:scale-95"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Add
          </button>
        </div>
      </header>

      {/* Progress Card */}
      <section className="mb-6 rounded-3xl border border-zinc-800/80 bg-zinc-900/70 p-5">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-400">Today&apos;s Progress</p>
            <p className="mt-0.5 text-2xl font-bold text-white">
              {completedCount}{" "}
              <span className="text-base font-normal text-zinc-500">/ {totalCount}</span>
            </p>
          </div>
          <span className="text-sm font-semibold text-emerald-400">{pct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Habit List */}
      {loading && habits.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/50"
            />
          ))}
        </div>
      ) : habits.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-zinc-800 p-8 text-center">
          <p className="text-sm text-zinc-400">No habits yet.</p>
          <button
            onClick={() => setShowAdd(true)}
            className="mt-3 rounded-full bg-zinc-800 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-700"
          >
            Create your first habit
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {habits.map((habit) => (
            <li
              key={habit.id}
              className="group flex items-center gap-3.5 rounded-2xl border border-zinc-800/80 bg-zinc-900/70 p-3.5 transition active:scale-[0.99]"
            >
              <button
                onClick={() => handleToggle(habit.id)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition"
                style={{
                  backgroundColor: habit.doneToday ? habit.color : "transparent",
                  borderColor: habit.doneToday ? habit.color : "#3f3f46",
                }}
                aria-label={`Toggle ${habit.name}`}
              >
                {habit.doneToday ? (
                  <Check className="h-5 w-5 stroke-[3] text-zinc-950" />
                ) : (
                  <span className="text-lg">{habit.emoji}</span>
                )}
              </button>

              <div
                onClick={() => handleToggle(habit.id)}
                className="min-w-0 flex-1 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`truncate text-sm font-semibold ${
                      habit.doneToday ? "text-zinc-400 line-through" : "text-white"
                    }`}
                  >
                    {habit.name}
                  </p>
                  {habit.streak > 0 && (
                    <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-amber-400">
                      <Flame className="h-3.5 w-3.5 fill-amber-400" />
                      {habit.streak}
                    </span>
                  )}
                </div>

                {/* 7-day dots */}
                <div className="mt-2 flex items-center gap-1.5">
                  {habit.last7Days.map((day) => (
                    <span
                      key={day.date}
                      title={day.date}
                      className="h-2 w-2 rounded-full transition"
                      style={{
                        backgroundColor: day.done ? habit.color : "#27272a",
                      }}
                    />
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleDelete(habit.id)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-600 transition hover:bg-zinc-800 hover:text-red-400"
                aria-label={`Delete ${habit.name}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Add Habit Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">New Habit</h2>
              <button
                onClick={() => setShowAdd(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Drink 3L Water"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Icon
                </label>
                <div className="flex flex-wrap gap-2">
                  {PRESET_EMOJIS.map((em) => (
                    <button
                      type="button"
                      key={em}
                      onClick={() => setNewEmoji(em)}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition ${
                        newEmoji === em
                          ? "border-emerald-500 bg-emerald-500/20"
                          : "border-zinc-800 bg-zinc-950"
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                  Color
                </label>
                <div className="flex gap-2.5">
                  {PRESET_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setNewColor(c)}
                      className={`h-8 w-8 rounded-full transition ${
                        newColor === c ? "ring-2 ring-white ring-offset-2 ring-offset-zinc-900" : ""
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !newName.trim()}
                className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-zinc-950 transition disabled:opacity-50"
              >
                {submitting ? "Adding..." : "Add Habit"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* iPhone Widget Setup Modal */}
      {showWidgetInfo && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
          <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">iPhone Widget Setup</h2>
              <button
                onClick={() => setShowWidgetInfo(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <ol className="space-y-2 text-xs leading-relaxed text-zinc-300">
              <li>1. Install the free <strong>Scriptable</strong> app from the iOS App Store.</li>
              <li>2. Copy <code className="text-emerald-400">widget/habit-tracker.scriptable.js</code> from this repo into a new script in Scriptable.</li>
              <li>3. Set <code className="text-emerald-400">WIDGET_API_URL</code> to:</li>
            </ol>
            <div className="mt-2 break-all rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 font-mono text-[11px] text-emerald-400">
              {widgetUrl}
            </div>
            <p className="mt-3 text-xs text-zinc-400">
              4. Long-press your iPhone Home Screen → <strong>+</strong> → <strong>Scriptable</strong> → pick Small, Medium, or Large → select your script.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
