"use client";

import { Modal } from "./Modal";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  /** e.g. "Delete task" - the dialog adds the "?". */
  title: string;
  /** The thing being deleted, shown on the quiet line. */
  itemName?: string;
  /** One short line of consequence. */
  note?: string;
  /** Older callers pass the whole sentence here; it becomes the note. */
  message?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
  loading?: boolean;
  /** Button label while loading. Defaults to the delete wording. */
  loadingText?: string;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  itemName,
  note,
  message,
  confirmText = "Delete",
  cancelText = "Cancel",
  variant = "danger",
  loading = false,
  loadingText = "Deleting...",
}: ConfirmDialogProps) {
  const consequence = note ?? message ?? "This can't be undone.";

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm" showClose={false}>
      <div className="py-1">
        <h2 className="text-[14px] font-semibold leading-5 text-[var(--text-bright)]">{title}?</h2>
        <p className="mt-1 text-[12.5px] leading-5 text-[var(--text-muted)]">
          {itemName ? `${itemName} \u00b7 ` : ""}
          {consequence}
        </p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--text-4)] transition-colors hover:bg-[color-mix(in_srgb,var(--line)_5%,transparent)] hover:text-[var(--text-bright)] disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={
              variant === "danger"
                ? "rounded-lg bg-[var(--danger)] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--on-accent)] transition-colors hover:bg-[var(--danger-hover)] disabled:opacity-60"
                : "rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--on-accent)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
            }
          >
            {loading ? loadingText : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
