import { NextRequest, NextResponse } from "next/server";
import { runReminders, runDueTaskRemindersForAll, type ReminderMode } from "@/lib/reminders";

// Called by a free scheduler (cron-job.org) twice a day:
//   8 PM  -> /api/cron/reminders?mode=evening
//   8 AM  -> /api/cron/reminders?mode=morning
// Requires header "Authorization: Bearer <CRON_SECRET>".
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const raw = new URL(request.url).searchParams.get("mode");
  try {
    // mode=due fires every task reminder whose time has come, for all users.
    if (raw === "due") return NextResponse.json(await runDueTaskRemindersForAll());
    const mode: ReminderMode = raw === "morning" ? "morning" : "evening";
    return NextResponse.json(await runReminders(mode));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Server error" }, { status: 500 });
  }
}
