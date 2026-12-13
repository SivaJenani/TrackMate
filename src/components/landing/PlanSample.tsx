"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import styles from "@/app/home.module.css";

const tasks = ["Set a weekly goal", "Plan tomorrow"];

export default function PlanSample() {
  const [done, setDone] = useState([true, false]);
  const count = done.filter(Boolean).length;

  return (
    <fieldset className={styles.sample}>
      <legend className="sr-only">Try a sample daily plan</legend>
      <div className={styles.sampleTitle}><strong>Sample daily plan</strong><span>{count} / {tasks.length}</span></div>
      <progress aria-label="Sample tasks completed" max={tasks.length} value={count} />
      {tasks.map((task, index) => (
        <label key={task}>
          <input type="checkbox" checked={done[index]} onChange={() => setDone(current => current.map((value, i) => i === index ? !value : value))} />
          <span className={styles.check}>{done[index] && <Check size={13} />}</span>
          <span>{task}</span>
        </label>
      ))}
    </fieldset>
  );
}

