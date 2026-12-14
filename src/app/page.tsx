import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarDays, CheckSquare, Flame, Target } from "lucide-react";
import LogoMark from "@/components/layout/Logo";
import localFont from "next/font/local";
import PlanSample from "@/components/landing/PlanSample";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import "@fontsource-variable/manrope";
import styles from "./home.module.css";

// Xirod by Raymond Larabie (CC0).
const xirod = localFont({ src: "./xirod.otf", weight: "400", display: "swap" });

const features = [
  { id: "tasks", name: "Tasks", icon: CheckSquare, text: "Prioritize your next step" },
  { id: "habits", name: "Habits", icon: Flame, text: "Build a daily streak" },
  { id: "goals", name: "Goals", icon: Target, text: "Follow each milestone" },
  { id: "calendar", name: "Calendar", icon: CalendarDays, text: "See deadlines at a glance" },
];

// Coordinates follow the mountain artwork's 600 × 300 viewBox.
const checkpoints = [[313, 284], [418, 229], [465, 170], [499, 126], [547, 106]];
const stars = [
  [23, 66], [90, 46], [189, 51], [271, 42], [324, 76], [367, 51],
  [404, 91], [460, 45], [575, 75], [352, 131], [296, 158], [49, 161],
];

function NightSky() {
  return (
    <g className={styles.sky} stroke="none">
      <defs>
        <linearGradient id="comet-tail">
          <stop stopColor="currentColor" />
          <stop offset=".35" stopColor="currentColor" stopOpacity=".42" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {stars.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${.45 + (i % 3) * .24})`}>
          <circle className={styles.star} r=".75" style={{ animationDelay: `-${i * 1.7}s` }} />
        </g>
      ))}
      {["translate(432 45) rotate(-26)", "translate(138 40) rotate(-19) scale(.64)", "translate(401 94) rotate(-33) scale(.74)"].map((transform, i) => (
        <g key={transform} transform={transform}>
          <g className={styles.comet} style={{ animationDelay: `${i * 8}s` }}>
            <path fill="url(#comet-tail)" d="M0 -.65 L54 0 L0 .65Z" />
            <circle r="1.1" fill="currentColor" />
          </g>
        </g>
      ))}
    </g>
  );
}

function SummitLights() {
  return (
    <>
      {[0, 1, 2].map(layer => (
        <g key={layer} className={styles.dust} style={{ animationDelay: `-${layer * 11}s` }}>
          {Array.from({ length: 38 }, (_, i) => {
            const x = (i * 137 + layer * 41) % 600;
            const y = 45 + (i * i * 31 + layer * 73) % 215;
            if (x > 476 && x < 554 && y < 112) return null;
            return <circle key={i} cx={x} cy={y} r={.28 + layer * .16} />;
          })}
        </g>
      ))}
      {checkpoints.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className={styles.pin} style={{ animationDelay: `${i * 4}s` }}>
            <circle r="5" className={styles.pulse} />
            <path fillRule="evenodd" d="M0 0C-1 -2 -5 -5 -5 -9A5 5 0 1 1 5 -9C5 -5 1 -2 0 0ZM-2.4 -9a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0" />
          </g>
        </g>
      ))}
      <g transform="translate(513.2 59.7)" stroke="none">
        {/* Cover the printed pennant, leaving the original pole in place. */}
        <rect className={styles.flagSky} y="-.5" width="14" height="8.5" />
        <linearGradient id="flag-fold">
          <stop stopColor="#08b6d7" />
          <stop offset=".35" stopColor="#63faff">
            <animate attributeName="offset" values=".25;.72;.25" dur="3.6s" repeatCount="indefinite" />
          </stop>
          <stop offset="1" stopColor="#00cbe7" />
        </linearGradient>
        <path fill="url(#flag-fold)" d="M0 0 Q6 2 12 3.5 Q6 5 0 7Z">
          <animate attributeName="d" dur="3.6s" repeatCount="indefinite" values="
            M0 0 C4 -2 8 4 12 3.5 C8 5 4 3 0 7Z;
            M0 0 C4 1 7 0 11 5 C7 3 4 6 0 7Z;
            M0 0 C4 4 8 1 12 3.5 C8 3 4 9 0 7Z;
            M0 0 C4 2 7 5 11 2 C7 7 4 7 0 7Z;
            M0 0 C4 -2 8 4 12 3.5 C8 5 4 3 0 7Z" />
        </path>
      </g>
      <g transform="translate(513 77)">
        <g className={styles.finish}>
          <circle className={styles.pulse} r="11" />
        </g>
      </g>
    </>
  );
}

export default function HomePage() {
  const demo = process.env.NEXT_PUBLIC_DISABLE_AUTH === "true";
  const startHref = demo ? "/dashboard" : "/auth/signup";

  return (
    <div className={styles.home} id="home">
      <header className={styles.header}>
        <nav aria-label="Main navigation" className={styles.nav}>
          <Link href="/" className={styles.brand}>
            <LogoMark className="size-8" ring="var(--logo-ring)" accent="var(--logo-accent)" />
            TrackMate
          </Link>
          <div className={styles.links}>
            <a href="#home">Home</a>
            <a href="#features">Features</a>
            <a href="#today">Try a plan</a>
          </div>
          <div className={styles.actions}>
            <ThemeToggle />
            <Link href={demo ? "/dashboard" : "/auth/login"}>
              {demo ? "Dashboard" : "Sign in"} <ArrowUpRight size={16} />
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <section className={styles.hero} aria-labelledby="headline">
          <div className={styles.landscape} aria-hidden="true">
            <div className={styles.clouds} />
            <svg className={styles.motion} viewBox="0 0 600 300">
              <NightSky />
              <SummitLights />
            </svg>
          </div>
          <div className={styles.copy}>
            <h1 id="headline" className={xirod.className}>Think big<br /><span>Start today</span></h1>
            <p>Plan your tasks, build habits and track your goals in one place</p>
            <div className={styles.buttons}>
              <Link className={styles.primary} href={startHref}>
                {demo ? "Open dashboard" : "Get started"} <ArrowRight size={17} />
              </Link>
              <a href="#today" className={styles.secondary}>Try a plan <ArrowDown size={15} /></a>
            </div>
          </div>
        </section>

        <nav id="features" aria-label="TrackMate features" className={styles.features}>
          {features.map(({ id, name, icon: Icon, text }) => (
            <Link key={id} id={id} href={`/${id}`}>
              <Icon className={styles.icon} size={24} strokeWidth={1.7} />
              <span><strong>{name}</strong><small>{text}</small></span>
              <ArrowUpRight className={styles.arrow} size={17} />
            </Link>
          ))}
        </nav>

        <PlanSample demo={demo} startHref={startHref} />
      </main>
      <footer className={styles.footer}>
        <span>© {new Date().getFullYear()} TrackMate</span>
        <a href="#home">Back to top ↑</a>
      </footer>
    </div>
  );
}
