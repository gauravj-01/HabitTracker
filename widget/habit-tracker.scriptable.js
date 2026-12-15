// Paste this into the free "Scriptable" iOS app (https://scriptable.app/)
// Then add a Scriptable widget (Small, Medium, or Large) to your iPhone Home Screen
// and choose this script.

// === CONFIGURATION ===
// Replace with your deployed Vercel URL (e.g. https://habit-tracker.vercel.app)
const BASE_URL = "https://YOUR-APP.vercel.app";
// Optional: if you set API_SECRET in Vercel, paste it here; otherwise leave ""
const API_SECRET = "";
// =====================

function getLocalDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function fetchData() {
  const today = getLocalDateStr();
  let url = `${BASE_URL.replace(/\/$/, "")}/api/widget?date=${today}`;
  if (API_SECRET) {
    url += `&token=${encodeURIComponent(API_SECRET)}`;
  }
  const req = new Request(url);
  req.timeoutInterval = 10;
  return await req.loadJSON();
}

function buildWidget(data) {
  const w = new ListWidget();
  w.backgroundColor = new Color("#09090b");
  w.url = BASE_URL; // Tapping the widget opens your web app!
  w.setPadding(14, 14, 14, 14);

  const family = config.widgetFamily || "medium";
  const maxRows = family === "small" ? 3 : family === "large" ? 8 : 4;

  // Header
  const header = w.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();

  const title = header.addText("Habits");
  title.font = Font.boldSystemFont(15);
  title.textColor = Color.white();

  header.addSpacer();

  const countText = header.addText(`${data.completedCount}/${data.totalCount}`);
  countText.font = Font.semiboldSystemFont(13);
  countText.textColor = new Color("#22c55e");

  w.addSpacer(8);

  const habits = (data.habits || []).slice(0, maxRows);

  if (habits.length === 0) {
    const empty = w.addText("No habits yet.\nTap to add one!");
    empty.font = Font.systemFont(12);
    empty.textColor = new Color("#a1a1aa");
    return w;
  }

  for (const h of habits) {
    const row = w.addStack();
    row.layoutHorizontally();
    row.centerAlignContent();

    const status = row.addText(h.doneToday ? "● " : "○ ");
    status.font = Font.boldSystemFont(13);
    status.textColor = h.doneToday ? new Color(h.color || "#22c55e") : new Color("#52525b");

    const name = row.addText(`${h.emoji} ${h.name}`);
    name.font = Font.mediumSystemFont(13);
    name.textColor = h.doneToday ? new Color("#a1a1aa") : Color.white();
    name.lineLimit = 1;

    row.addSpacer();

    if (family !== "small" && Array.isArray(h.last7)) {
      const dots = row.addStack();
      dots.layoutHorizontally();
      dots.spacing = 3;
      for (const done of h.last7) {
        const dot = dots.addText("●");
        dot.font = Font.systemFont(7);
        dot.textColor = done ? new Color(h.color || "#22c55e") : new Color("#27272a");
      }
      row.addSpacer(6);
    }

    if (h.streak > 0) {
      const streak = row.addText(`🔥${h.streak}`);
      streak.font = Font.semiboldSystemFont(11);
      streak.textColor = new Color("#f59e0b");
    }

    w.addSpacer(5);
  }

  w.addSpacer();
  return w;
}

try {
  const data = await fetchData();
  const widget = buildWidget(data);
  if (config.runsInWidget) {
    Script.setWidget(widget);
  } else {
    await widget.presentMedium();
  }
} catch (err) {
  const w = new ListWidget();
  w.backgroundColor = new Color("#09090b");
  const t = w.addText("Could not load habits.\nCheck BASE_URL in script.");
  t.font = Font.systemFont(12);
  t.textColor = new Color("#f87171");
  if (config.runsInWidget) {
    Script.setWidget(w);
  } else {
    await w.presentSmall();
  }
}

Script.complete();
