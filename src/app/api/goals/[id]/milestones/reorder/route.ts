import { NextRequest, NextResponse } from "next/server";
import { reorderMilestones } from "@/services/goals";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const order = Array.isArray(body?.order)
      ? (body.order as unknown[]).filter((x): x is string => typeof x === "string")
      : [];
    if (order.length === 0) return NextResponse.json({ error: "order is required" }, { status: 400 });

    const { error } = await reorderMilestones(id, order);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Server error";
    if (msg === "Unauthorized") return NextResponse.json({ error: msg }, { status: 401 });
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
