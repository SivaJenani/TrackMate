import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import LogoMark from "@/components/layout/Logo";
import PlanSample from "@/components/landing/PlanSample";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import styles from "./home.module.css";

const chapters = [
  { id: "tasks", name: "Tasks", title: "Find your next task.", text: "Keep deadlines, priorities and project links together.", art: "task-list" },
  { id: "habits", name: "Habits", title: "Build a rhythm.", text: "Log your routines and follow the streaks you build.", art: "habit-calendar" },
  { id: "goals", name: "Goals", title: "See the bigger picture.", text: "Break a goal into milestones and track each one.", art: "milestones" },
];

export default function HomePage() {
  const demo = process.env.NEXT_PUBLIC_DISABLE_AUTH === "true";
  const startHref = demo ? "/dashboard" : "/auth/signup";

  return (
    <div className={styles.home}>
      <header className={styles.header}>
        <nav aria-label="Main navigation" className={styles.nav}>
          <Link href="/" className={styles.brand}><LogoMark className="size-8" ring="var(--logo-ring)" accent="var(--logo-accent)" />TrackMate</Link>
          <div className={styles.navLinks}>{chapters.map(({ id, name }) => <a key={id} href={`#${id}`}>{name}</a>)}</div>
          <div className={styles.actions}><ThemeToggle /><Link href={demo ? "/dashboard" : "/auth/login"}>{demo ? "Dashboard" : "Sign in"} <ArrowUpRight size={15} /></Link></div>
        </nav>
      </header>
      <main className={styles.main}>
        <section id="today" className={styles.hero}>
          <div className={styles.copy}>
            <h1>Discipline today.<br /><em>Freedom</em><br />tomorrow.</h1>
            <p>Plan the work ahead, keep up with daily habits and see your goals take shape.</p>
            <div className={styles.heroActions}>
              <Link className={styles.primary} href={startHref}>{demo ? "Open dashboard" : "Get started"} <ArrowRight size={17} /></Link>
              <a href="#features">Explore features <ArrowDown size={15} /></a>
            </div>
          </div>
          <div className={styles.desk}>
            <Image className={styles.planner} src="/landing/ink-planner.webp" alt="An open planner with a weekly calendar and task checklist" width={768} height={768} sizes="(max-width: 740px) 85vw, 43vw" preload />
            <PlanSample />
          </div>
        </section>
        <section id="features" className={styles.features} aria-labelledby="feature-title">
          <h2 id="feature-title">Inside TrackMate</h2>
          <div className={styles.cards}>{chapters.map(({ id, name, title, text, art }) => (
            <article key={id} id={id} className={styles.card}>
              <Link href={`/${id}`} aria-label={`Open ${name.toLowerCase()}`}>
                <div className={styles.cardTop}><span>{name}</span><ArrowUpRight size={20} /></div>
                <Image src={`/landing/ink-${art}.webp`} alt="" width={768} height={768} sizes="(max-width: 740px) 52vw, 18vw" />
                <h3>{title}</h3><p>{text}</p>
              </Link>
            </article>
          ))}</div>
        </section>
      </main>
      <footer className={styles.footer}><Link href="/" className={styles.brand}>TrackMate</Link><Link href={startHref}>{demo ? "Open dashboard" : "Create an account"} <ArrowRight size={16} /></Link></footer>
    </div>
  );
}
