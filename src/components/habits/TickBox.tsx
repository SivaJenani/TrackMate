"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

/**
 * Preview-only tick control for the habits day list.
 * ?tick=1|2|3 picks the option; default is 1 (outline).
 */
const TICK_COLORS: Record<string, string> = {
  cyan: "#36d2ff",
  white: "#ecf0e5",
  mint: "#34D399",
  amber: "#F59E0B",
  violet: "#C084FC",
};

const TICK_PATHS: Record<string, { d: string; w: number }> = {
  crisp: { d: "M20 6 9 17l-5-5", w: 2.5 },
  round: { d: "M6 12.6l4.1 4.1L17.6 7.2", w: 3 },
  bold: { d: "M20 6 9 17l-5-5", w: 3.6 },
  long: { d: "M3 12.4l5.2 5.2L19.5 5.2", w: 2 },
  brush: { d: "M4 12.8c2.2 1 3.7 2.6 4.8 4.5C11 13.4 14.2 8 20.2 4.4", w: 2.4 },
};

function TickMark({ style, color }: { style: string; color: string }) {
  const p = TICK_PATHS[style] || TICK_PATHS.crisp;
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={p.d} stroke={color} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TickBox({ logged }: { logged: boolean }) {
  const [v, setV] = useState<"1" | "2" | "3">("3");
  const [color, setColor] = useState("#36d2ff");
  const [style, setStyle] = useState("crisp");
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("tick");
    if (t === "1" || t === "2") setV(t);
    const c = TICK_COLORS[q.get("tickc") || "cyan"];
    if (c) setColor(c);
    const st = q.get("tickstyle");
    if (st && TICK_PATHS[st]) setStyle(st);
  }, []);

  if (v === "2") {
    return (
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] ${
          logged ? "bg-[#36d2ff] text-[#0F1424]" : "border border-white/25"
        }`}
      >
        {logged && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
    );
  }

  if (v === "3") {
    return (
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">
        {logged ? <TickMark style={style} color={color} /> : <span className="h-5 w-5 rounded-[5px] border border-white/20" />}
      </span>
    );
  }

  return (
    <span
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border ${
        logged ? "border-[#36d2ff] text-[#36d2ff]" : "border-white/25"
      }`}
    >
      {logged && <Check className="h-3 w-3" strokeWidth={3} />}
    </span>
  );
}
