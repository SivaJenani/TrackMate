import { Pencil } from "lucide-react";

interface EditButtonProps {
  kind: "task" | "goal" | "habit";
  name: string;
  onClick: () => void;
}

export function EditButton({ kind, name, onClick }: EditButtonProps) {
  return (
    <button
      type="button"
      aria-label={`Edit ${kind} ${name}`}
      onClick={onClick}
      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-[var(--accent)] hover:bg-[var(--surface-4)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
    >
      <Pencil className="size-3.5" aria-hidden="true" /> Edit
    </button>
  );
}
