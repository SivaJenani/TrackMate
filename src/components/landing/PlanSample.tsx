"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Footprints, Mountain } from "lucide-react";
import styles from "@/app/home.module.css";

const stages = [
  { title: "Warm up with a walk", km: 1 },
  { title: "Alternate running and walking", km: 3 },
  { title: "Cool down with a walk", km: 1 },
];
const target = stages.reduce((sum, stage) => sum + stage.km, 0);
// Each point marks a kilometre along the sample route.
const heights = [100, 78, 81, 56, 48, 22];
const route = heights.reduce((path, y, i) => {
  if (!i) return `M10 ${y}`;
  const mid = 10 + (i - .5) * 76;
  return path + ` C${mid} ${heights[i - 1]} ${mid} ${y} ${10 + i * 76} ${y}`;
}, "");

export default function PlanSample({ demo, startHref }: { demo: boolean; startHref: string }) {
  const [done, setDone] = useState(() => stages.map((_, i) => i === 0));
  const distance = stages.reduce((sum, stage, i) => sum + (done[i] ? stage.km : 0), 0);
  const percent = distance / target * 100;
  const next = done.indexOf(false);

  return (
    <div className={styles.plans} id="today">
      <section className={styles.story} aria-labelledby="plan-title">
        <span className={styles.chapter}><Footprints size={18} /> Sample plan</span>
        <h2 id="plan-title">Today&rsquo;s <em>run</em></h2>
        <fieldset className={styles.sample}>
          <legend className="sr-only">Mark each stage complete</legend>
          {stages.map(({ title, km }, index) => (
            <label key={title} data-next={index === next}>
              <input type="checkbox" checked={done[index]}
                onChange={() => setDone(current => current.map((value, i) => i === index ? !value : value))} />
              <span className={styles.check}>{done[index] && <Check size={14} strokeWidth={2.5} />}</span>
              <span>{title}</span>
              <small>{km} km</small>
            </label>
          ))}
        </fieldset>
        <Link href={startHref} className={styles.planLink}>
          {demo ? "Open dashboard" : "Get started"} <ArrowRight size={16} />
        </Link>
      </section>
      <section className={styles.story} aria-labelledby="goal-title">
        <span className={styles.chapter}><Mountain size={18} /> Goal progress</span>
        <h2 id="goal-title">Your first <em>5K</em></h2>
        <div className={styles.distance} aria-live="polite">
          <span><strong>{distance} km</strong> of {target} km</span>
          <span>{percent === 100 ? "Goal reached" : percent + "% complete"}</span>
        </div>
        <svg className={styles.route} viewBox="0 0 400 116" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="route-fill" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".24" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
            <clipPath id="covered"><rect width={10 + distance * 76} height="116" /></clipPath>
          </defs>
          <path d={route} stroke="var(--muted)" opacity=".55" strokeWidth="1.5" strokeDasharray="4 5" fill="none" />
          <g clipPath="url(#covered)">
            <path d={route + " V116 H10Z"} fill="url(#route-fill)" />
            <path d={route} stroke="currentColor" strokeWidth="3" fill="none" />
          </g>
          {heights.map((y, km) => (
            <g key={km} transform={`translate(${10 + km * 76} ${y})`}>
              {km === distance && <circle r="10" fill="currentColor" opacity=".18" />}
              <circle r={km === distance ? 5 : 3} fill={km <= distance ? "currentColor" : "var(--base)"}
                stroke={km <= distance ? "currentColor" : "var(--muted)"} strokeWidth="1.5" />
            </g>
          ))}
          <path d="M390 18 V3 l10 4 -10 4" stroke="currentColor" fill="currentColor" />
        </svg>
        <Link className={styles.planLink} href={demo ? "/goals" : startHref}>
          {demo ? "Open goals" : "Create an account"} <ArrowRight size={16} />
        </Link>
      </section>
    </div>
  );
}
