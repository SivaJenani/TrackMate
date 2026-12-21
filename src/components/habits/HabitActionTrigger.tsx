"use client";

import { createElement, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { getHabitIcon } from "@/lib/habit-icons";
import type { Habit } from "@/types";

interface Props {
  habit: Habit;
  children: ReactNode;
  onEdit: (habit: Habit) => void;
  onDelete: (habit: Habit) => void;
  onTap?: () => void;
  checked?: boolean;
  disabled?: boolean;
  className?: string;
}

export function HabitActionTrigger({ habit, children, onEdit, onDelete, onTap, checked, disabled, className }: Props) {
  const [anchor, setAnchor] = useState<{ x: number; y: number; right: number; middle: number; above: boolean } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const origin = useRef({ x: 0, y: 0 });
  const held = useRef(false);
  const cancelHold = () => clearTimeout(timer.current);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (anchor) dialog.current?.showModal();
  }, [anchor]);

  function close() {
    held.current = false;
    dialog.current?.close();
    setAnchor(null);
    opener.current?.focus({ preventScroll: true });
  }

  function openAtTrigger(button = trigger.current) {
    if (!button) return;
    opener.current = button;
    const rect = button.getBoundingClientRect();
    const above = rect.top >= 78;
    setAnchor({ x: rect.left, y: above ? rect.top - 68 : rect.bottom + 12,
      right: Math.min(rect.right, rect.left + 240), middle: rect.top + rect.height / 2, above });
  }

  return <>
    <button ref={trigger} type="button" className={`habit-action-trigger ${className ?? ""}`}
      disabled={disabled} aria-pressed={checked}
      aria-label={onTap ? `${habit.name}, toggle completion` : `Actions for ${habit.name}`}
      aria-expanded={Boolean(anchor)} aria-haspopup="dialog" title="Hold or right-click for habit actions"
      onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return;
        cancelHold();
        held.current = false;
        origin.current = { x: e.clientX, y: e.clientY };
        timer.current = setTimeout(() => { held.current = true; openAtTrigger(); }, 500);
      }}
      onPointerMove={e => {
        if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > 8) cancelHold();
      }}
      onPointerUp={cancelHold} onPointerCancel={cancelHold} onPointerLeave={cancelHold}
      onContextMenu={e => {
        e.preventDefault();
        cancelHold();
        held.current = true;
        openAtTrigger();
      }}
      onKeyDown={e => {
        if (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10")) {
          e.preventDefault();
          openAtTrigger();
        }
      }}
      onClick={e => {
        if (e.detail === 0 && !onTap) openAtTrigger();
        else if (!held.current) onTap?.();
        held.current = false;
      }}>{children}</button>

    {onTap && <button type="button" aria-label={`Actions for ${habit.name}`}
      aria-haspopup="dialog" aria-expanded={Boolean(anchor)}
      className="grid size-11 shrink-0 place-items-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--wash-2)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
      onClick={e => openAtTrigger(e.currentTarget)}>
      <Ellipsis size={18} aria-hidden="true" />
    </button>}

    {anchor && createPortal(
      <dialog ref={dialog} className="habit-popup" data-placement={anchor.above ? "above" : "below"} aria-label={`Actions for ${habit.name}`}
        style={{ "--popup-x": `${anchor.x}px`, "--popup-y": `${anchor.y}px`,
          "--name-end": `${anchor.right}px`, "--name-middle": `${anchor.middle}px`,
          "--habit-color": habit.color || "var(--accent)" } as React.CSSProperties}
        onCancel={e => { e.preventDefault(); close(); }}
        onPointerDown={e => { if (e.target === dialog.current) close(); }}>
        <div className="habit-popup-heading">
          <span className="habit-popup-icon">{createElement(getHabitIcon(habit), { size: 18, "aria-hidden": true })}</span>
          <div><strong>{habit.name}</strong><span>{habit.frequency}</span></div>
        </div>
        <div className="habit-popup-panel">
          <button type="button" onClick={() => { close(); onEdit(habit); }}><Pencil size={17} />Edit</button>
          <button type="button" className="habit-delete" onClick={() => { close(); onDelete(habit); }}><Trash2 size={17} />Delete</button>
        </div>
      </dialog>, document.body)}
  </>;
}
