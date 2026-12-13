import Link from "next/link";
import LogoMark from "@/components/layout/Logo";
import { Check, Flame, ExternalLink } from "lucide-react";
import Reveal from "@/components/landing/Reveal";

const btnP = "inline-flex items-center justify-center border border-[var(--accent)] px-8 py-3.5 text-[11px] font-semibold uppercase tracking-[0.25em] text-[var(--accent)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent)] hover:text-[var(--text)] hover:shadow-[0_10px_32px_rgba(54,210,255,0.28)]";
const btnG = "inline-flex items-center justify-center border border-white/25 px-8 py-3.5 text-[11px] font-semibold uppercase tracking-[0.25em] text-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/70 hover:text-[var(--accent)] hover:shadow-[0_10px_28px_rgba(54,210,255,0.12)]";

function DotRing({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 120 120" className={className}>
      <circle cx="60" cy="60" r="52" fill="none" stroke="var(--accent)" strokeOpacity="0.5" strokeWidth="3" strokeDasharray="0.1 10" strokeLinecap="round" />
    </svg>
  );
}

function DotGrid({ className = "", cols = 5, rows = 4 }: { className?: string; cols?: number; rows?: number }) {
  const dots = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) dots.push([c * 16 + 4, r * 16 + 4]);
  return (
    <svg aria-hidden viewBox={`0 0 ${cols * 16} ${rows * 16}`} className={className}>
      {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.2" fill="var(--accent)" opacity={i % 3 === 0 ? 0.9 : 0.35} />)}
    </svg>
  );
}

function OrbitArt({ variant = "orbit", className = "" }: { variant?: "orbit" | "burst"; className?: string }) {
  const rings = [
    { rx: 88, ry: 34, rot: -18, o: 0.55 },
    { rx: 88, ry: 34, rot: 24, o: 0.38 },
    { rx: 72, ry: 56, rot: -44, o: 0.3 },
    { rx: 60, ry: 60, rot: 62, o: 0.25 },
  ];
  const dots: Array<[number, number, number, number]> = [
    [188, 96, 2.6, 0.9], [12, 104, 2.2, 0.5], [142, 34, 2.4, 0.7], [60, 168, 2, 0.45],
    [100, 12, 2.2, 0.6], [32, 52, 1.8, 0.4], [168, 150, 2, 0.5], [100, 100, 3, 0.9],
  ];
  const rays = Array.from({ length: 24 }, (_, i) => {
    const a = (i * 15 * Math.PI) / 180;
    const len = 78 + (i % 3) * 8;
    return { x2: 100 + len * Math.cos(a), y2: 100 + len * Math.sin(a) };
  });
  return (
    <svg aria-hidden viewBox="0 0 200 200" className={className}>
      {variant === "burst" && rays.map((r, i) => (
        <line key={i} x1="100" y1="100" x2={r.x2} y2={r.y2} stroke="var(--accent)" strokeOpacity="0.14" strokeWidth="1" />
      ))}
      <circle cx="100" cy="100" r="96" fill="none" stroke="var(--accent)" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="2 8" />
      {rings.map((r, i) => (
        <ellipse key={i} cx="100" cy="100" rx={r.rx} ry={r.ry} transform={`rotate(${r.rot} 100 100)`} fill="none" stroke="var(--accent)" strokeOpacity={r.o} strokeWidth="1.2" />
      ))}
      {dots.map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} fill="var(--accent)" opacity={o} />)}
    </svg>
  );
}

function Tick({ on, habit, color }: { on?: boolean; habit?: boolean; color?: string }) {
  const style = habit
    ? on ? "" : "border-white/20"
    : on ? "border-transparent bg-[#0aa5c9] text-white" : "border-white/25";
  const c = color || "var(--accent)";
  return (
    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${style}`}
      style={habit && on ? { borderColor: `${c}CC`, backgroundColor: `${c}12`, color: c } : undefined}>
      {on && <Check className="h-3.5 w-3.5" strokeWidth={3.5} />}
    </span>
  );
}

function PlanMock() {
  return (
    <div className="w-full rounded-2xl border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[var(--surface-2)] p-5 text-left sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-base font-semibold text-[var(--text-strong)]">Today&apos;s Plan</p>
          <p className="text-xs text-[var(--text-muted-2)]">Your day at a glance</p>
        </div>
        <span className="text-sm font-semibold text-[var(--accent)]">3/6 done</span>
      </div>
      <ul className="mt-4 divide-y divide-[color-mix(in_srgb,var(--line)_6%,transparent)]">
        {[
          { t: "Finish project report", on: true, tag: "High", c: "var(--accent)" },
          { t: "Solve 2 coding problems", on: false, tag: "Medium", c: "#7f9cff", link: true, prog: true },
          { t: "Revise notes", on: false, tag: "Low", c: "#64748b" },
        ].map((r) => (
          <li key={r.t} className="flex items-center gap-3 py-2.5">
            <Tick on={r.on} />
            <div className="min-w-0 flex-1">
              <p className={`text-sm ${r.on ? "text-[var(--text-muted-3)] line-through" : "text-[var(--text-strong)]"}`}>{r.t}</p>
              {(r.prog || r.link) && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {r.prog && <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--accent)_50%,transparent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]"><span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />In progress</span>}
                  {r.link && <span className="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--accent)_40%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]"><ExternalLink className="h-3 w-3" />Open</span>}
                </div>
              )}
            </div>
            <span className="text-[11px] font-semibold" style={{ color: r.c }}>{r.tag}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-[color-mix(in_srgb,var(--line)_8%,transparent)] pt-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted-2)]">Habits · 2/3</p>
        <ul className="mt-1 divide-y divide-[color-mix(in_srgb,var(--line)_6%,transparent)]">
          {[{ t: "Morning meditation", on: true, c: "var(--mint)" }, { t: "Read 20 pages", on: true, c: "#FBBF24" }, { t: "Evening walk", on: false, c: "#60A5FA" }].map((h) => (
            <li key={h.t} className="flex items-center gap-3 py-2.5">
              <Tick on={h.on} habit color={h.c} />
              <Flame className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className={`text-sm ${h.on ? "text-[var(--text-muted-3)] line-through" : "text-[var(--text-strong)]"}`}>{h.t}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function PlanMini() {
  const rows = [
    { t: "Finish project report", on: true },
    { t: "Solve 2 coding problems", on: false },
    { t: "Read 20 pages", on: true, habit: true },
    { t: "Evening walk", on: false, habit: true },
  ];
  return (
    <div className="w-full rounded-xl border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[var(--surface-2)] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--accent)_35%,transparent)] hover:shadow-[0_14px_40px_rgba(54,210,255,0.08)]">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-[var(--text-strong)]">Today&apos;s Plan</p>
        <span className="text-xs font-semibold text-[var(--accent)]">2/4 done</span>
      </div>
      <ul className="mt-3 divide-y divide-[color-mix(in_srgb,var(--line)_6%,transparent)]">
        {rows.map((r) => (
          <li key={r.t} className="flex items-center gap-3 py-2">
            <Tick on={r.on} />
            {r.habit && <Flame className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
            <span className={`text-[13px] ${r.on ? "text-[var(--text-muted-3)] line-through" : "text-[var(--text-strong)]"}`}>{r.t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TaskMini() {
  const rows = [
    { t: "Prepare design review", tag: "Due today", c: "var(--accent)", prog: true, link: true },
    { t: "Book dentist appointment", tag: "Fri", c: "#7f9cff", prog: false, link: false },
    { t: "Read chapter 4", tag: "No deadline", c: "#64748b", prog: false, link: true },
  ];
  return (
    <div className="w-full rounded-xl border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[var(--surface-2)] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--accent)_35%,transparent)] hover:shadow-[0_14px_40px_rgba(54,210,255,0.08)]">
      <ul className="divide-y divide-[color-mix(in_srgb,var(--line)_6%,transparent)]">
        {rows.map((r) => (
          <li key={r.t} className="flex items-center gap-3 py-2.5">
            <Tick on={false} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] text-[var(--text-strong)]">{r.t}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {r.prog && <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--accent)_50%,transparent)] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]"><span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />In progress</span>}
                {r.link && <span className="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--accent)_40%,transparent)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent)]"><ExternalLink className="h-2.5 w-2.5" />Open</span>}
              </div>
            </div>
            <span className="text-[10px] font-semibold" style={{ color: r.c }}>{r.tag}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Week({ days, color = "var(--accent)" }: { days: number[]; color?: string }) {
  return (
    <div className="mt-3 flex gap-2">
      {days.map((d, i) => (
        <span key={i} className={`flex h-7 w-7 items-center justify-center rounded-md border ${d ? "" : "border-[color-mix(in_srgb,var(--line)_14%,transparent)]"}`}
          style={d ? { borderColor: `${color}CC`, backgroundColor: `${color}12`, color } : undefined}>
          {d ? <Check className="h-3.5 w-3.5" strokeWidth={3.5} /> : null}
        </span>
      ))}
    </div>
  );
}

function HabitMini() {
  return (
    <div className="w-full rounded-xl border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[var(--surface-2)] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--accent)_35%,transparent)] hover:shadow-[0_14px_40px_rgba(54,210,255,0.08)]">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-[var(--text-strong)]">Morning meditation</p>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]"><Flame className="h-3.5 w-3.5" />7</span>
      </div>
      <Week days={[1, 1, 1, 0, 1, 1, 0]} color="var(--mint)" />
      <div className="mt-4 flex items-center justify-between border-t border-[color-mix(in_srgb,var(--line)_8%,transparent)] pt-3">
        <p className="text-sm font-semibold text-[var(--text-strong)]">Read 20 pages</p>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]"><Flame className="h-3.5 w-3.5" />12</span>
      </div>
      <Week days={[1, 1, 1, 1, 1, 0, 0]} color="#FBBF24" />
    </div>
  );
}

function GoalMini() {
  const miles = [{ t: "Finish syllabus", d: true }, { t: "Two mock tests", d: true }, { t: "Revise weak topics", d: false }, { t: "Final revision week", d: false }];
  return (
    <div className="w-full rounded-xl border border-[color-mix(in_srgb,var(--line)_10%,transparent)] bg-[var(--surface-2)] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[color-mix(in_srgb,var(--accent)_35%,transparent)] hover:shadow-[0_14px_40px_rgba(54,210,255,0.08)]">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-[var(--text-strong)]">Ace the exams</p>
        <span className="text-xs text-[var(--text-muted-2)]">2 of 4 done</span>
      </div>
      <ul className="mt-3 space-y-2.5">
        {miles.map((m, i) => (
          <li key={m.t} className="flex items-center gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] text-[10px] font-semibold text-[var(--accent)]">{i + 1}</span>
            <span className={`flex-1 text-[13px] ${m.d ? "text-[var(--text-muted-3)] line-through" : "text-[var(--text-strong)]"}`}>{m.t}</span>
            <Tick on={m.d} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex gap-1.5">
        {[1, 1, 0, 0].map((x, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${x ? "bg-[var(--accent)]" : "bg-[color-mix(in_srgb,var(--line)_10%,transparent)]"}`} />)}
      </div>
    </div>
  );
}

function Band({ id, alt, flip, kicker, title, text, art, children }: {
  id: string; alt?: boolean; flip?: boolean; kicker: string; title: string; text: string; art?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <section id={id} className={`scroll-mt-20 ${alt ? "border-y border-[color-mix(in_srgb,var(--line)_5%,transparent)] bg-[var(--bg)]" : ""}`}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:gap-20">
        <Reveal className={flip ? "lg:order-2" : ""}>
          <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">
            <span className="h-px w-8 bg-[var(--accent)]" />{kicker}
          </p>
          <h2 className="mt-5 text-3xl font-bold leading-[1.15] tracking-tight text-[var(--text-white)] sm:text-[2.6rem]">{title}</h2>
          <p className="mt-5 max-w-md leading-relaxed text-[var(--text-3)]">{text}</p>
          <div className="mt-8"><Link href="/auth/signup" className={btnP}>Get started free</Link></div>
        </Reveal>
        <Reveal delay={140} className={`relative mx-auto w-full max-w-md ${flip ? "lg:order-1" : ""}`}>
          {art ?? <DotRing className={`lm-orbit-spin absolute -top-10 h-28 w-28 ${flip ? "-right-6" : "-left-6"} hidden sm:block`} />}
          <DotGrid className={`lm-breathe absolute -bottom-8 h-16 w-20 ${flip ? "-left-4" : "-right-4"} hidden sm:block`} />
          <div className="relative">{children}</div>
        </Reveal>
      </div>
    </section>
  );
}

const steps = [
  { n: "01", title: "Add your tasks, habits and goals", text: "Start small. One task and one habit is enough." },
  { n: "02", title: "Pick what goes into today", text: "Your plan is yours. Nothing is added behind your back." },
  { n: "03", title: "Tick things off", text: "Watch streaks build and goal progress move." },
];

const also = ["Calendar", "Deadlines", "Inbox and email reminders", "Links on tasks and habits", "Status: Start, In progress, Paused"];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--bg)] text-[var(--text)]" style={{ colorScheme: "dark" }}>
      <nav className="border-b border-[color-mix(in_srgb,var(--line)_6%,transparent)]">
        <div className="mx-auto flex h-[76px] max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <LogoMark className="h-7 w-7" />
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--text-white)] sm:text-sm sm:tracking-[0.25em]">TrackMate<span className="text-[var(--accent)]">.</span></span>
          </Link>
          <div className="hidden items-center gap-9 lg:flex">
            {["today", "tasks", "habits", "goals"].map((id) => (
              <a key={id} href={`#${id}`} className="text-[11px] font-medium uppercase tracking-[0.22em] text-[var(--text-3)] transition-colors hover:text-[var(--text-white)]">
                {id === "today" ? "Today's Plan" : id[0].toUpperCase() + id.slice(1)}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <Link href="/auth/login" className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-2)] transition-colors hover:text-[var(--text-white)]">Sign in</Link>
            <Link href="/auth/signup" className="whitespace-nowrap border border-[var(--accent)] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--text)] sm:px-4">Get started</Link>
          </div>
        </div>
      </nav>

      <header className="relative">
        <DotGrid cols={4} rows={6} className="lm-breathe absolute right-[6%] top-16 hidden h-24 w-16 lg:block" />
        <span aria-hidden className="absolute left-[8%] top-24 hidden h-2 w-2 rounded-full bg-[var(--accent)] lg:block" />
        <span aria-hidden className="absolute bottom-24 right-[12%] hidden h-1.5 w-1.5 rounded-full bg-[color-mix(in_srgb,var(--accent)_60%,transparent)] lg:block" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-32">
          <div className="text-center lg:text-left">
            <p className="lm-hero-in flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--accent)] lg:justify-start">
              <span className="h-px w-8 bg-[var(--accent)]" />Tasks &middot; Habits &middot; Goals
            </p>
            <h1 className="lm-hero-in mt-7 text-[2.7rem] font-bold leading-[1.12] tracking-tight text-[var(--text-white)] sm:text-6xl lg:text-[4.2rem]" style={{ animationDelay: "90ms" }}>
              Plan your day.<br />
              <em className="text-[var(--accent)]">Build the habit.</em><br />
              Hit the goal.
            </h1>
            <p className="lm-hero-in mx-auto mt-7 max-w-lg leading-relaxed text-[var(--text-3)] lg:mx-0" style={{ animationDelay: "180ms" }}>
              TrackMate keeps your tasks, daily habits and long-term goals together, with a simple Today&apos;s Plan so you always know what to do next.
            </p>
            <div className="lm-hero-in mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center lg:justify-start" style={{ animationDelay: "270ms" }}>
              <Link href="/auth/signup" className={`${btnP} w-full sm:w-auto`}>Get started free</Link>
              <Link href="/auth/login" className={`${btnG} w-full sm:w-auto`}>Sign in</Link>
            </div>
            <p className="lm-hero-in mt-6 text-[11px] uppercase tracking-[0.22em] text-[var(--text-muted-3)]" style={{ animationDelay: "350ms" }}>Free to use &middot; No card needed</p>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <OrbitArt className="lm-orbit-spin pointer-events-none absolute -right-16 -top-20 hidden w-56 opacity-80 sm:block" />
            <DotGrid className="lm-breathe absolute -bottom-10 -right-6 hidden h-16 w-20 sm:block" />
            <div className="lm-hero-in relative" style={{ animationDelay: "200ms" }}><PlanMock /></div>
          </div>
        </div>
      </header>

      <Band id="today" kicker="Today's Plan" title="One list for the day ahead"
        text="Start each morning by choosing what you will do today. Tasks and habits live in the same list, and you tick them off as the day goes.">
        <PlanMini />
      </Band>

      <Band id="tasks" alt flip kicker="Tasks" title="Deadlines, priorities, links"
        text="Every task carries a priority and a deadline, and you can attach a link to open the work itself with one tap."
        art={<OrbitArt className="lm-orbit-spin-rev pointer-events-none absolute -top-20 -right-16 hidden w-48 opacity-70 sm:block" />}>
        <TaskMini />
      </Band>

      <Band id="habits" kicker="Habits" title="Small ticks, every day"
        text="A month grid with streaks. Tap a day to log it, undo just as fast, and watch the streak grow."
        art={<img src="/landing/sisyphus.webp" alt="" className="lm-float pointer-events-none absolute -top-28 right-0 hidden w-44 opacity-80 mix-blend-lighten sm:block" />}>
        <HabitMini />
      </Band>

      <Band id="goals" alt flip kicker="Goals" title="See the progress add up"
        text="Break a goal into milestones. Each one you finish moves the bar, so the long term stays visible."
        art={<OrbitArt variant="burst" className="lm-orbit-spin pointer-events-none absolute -top-16 -left-24 hidden w-52 opacity-80 sm:block" />}>
        <GoalMini />
      </Band>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-28">
        <p className="flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">
          <span className="h-px w-8 bg-[var(--accent)]" />How it works<span className="h-px w-8 bg-[var(--accent)]" />
        </p>
        <h2 className="mt-5 text-center text-3xl font-bold leading-[1.15] tracking-tight text-[var(--text-white)] sm:text-[2.6rem]">Up and running in a minute</h2>
        <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 120} className="text-center md:text-left">
              <p className="text-4xl font-bold italic text-[var(--accent)]">{s.n}</p>
              <h3 className="mt-4 text-lg font-semibold text-[var(--text-white)]">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-3)]">{s.text}</p>
            </Reveal>
          ))}
        </div>
        <Reveal delay={200} className="mt-16 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] pt-10">
          {also.map((a) => (
            <span key={a} className="flex items-center gap-2.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--text-muted-2)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />{a}
            </span>
          ))}
        </Reveal>
      </section>

      <section className="border-t border-[color-mix(in_srgb,var(--line)_5%,transparent)] bg-[var(--bg)]">
        <div className="relative mx-auto max-w-4xl px-5 py-20 text-center sm:px-8 sm:py-28">
          <Reveal className="relative">
          <DotGrid cols={6} rows={2} className="lm-breathe mx-auto h-8 w-24" />
          <h2 className="mt-8 text-3xl font-bold leading-[1.15] tracking-tight text-[var(--text-white)] sm:text-5xl">Make <em className="text-[var(--accent)]">today</em> count</h2>
          <p className="mx-auto mt-5 max-w-md leading-relaxed text-[var(--text-3)]">Create your free account and plan your first day in a minute.</p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/auth/signup" className={`${btnP} w-full sm:w-auto`}>Get started free</Link>
            <Link href="/auth/login" className={`${btnG} w-full sm:w-auto`}>Sign in</Link>
          </div>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-[color-mix(in_srgb,var(--line)_6%,transparent)] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 sm:flex-row sm:px-8">
          <div className="flex items-center gap-2">
            <LogoMark className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--text-white)]">TrackMate<span className="text-[var(--accent)]">.</span></span>
          </div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[var(--text-muted-3)]">Plan your day &middot; Build the habit &middot; Hit the goal</p>
          <p className="text-[11px] text-[var(--text-muted-3)]">&copy; {new Date().getFullYear()} TrackMate</p>
        </div>
      </footer>
    </div>
  );
}
