"use client";

import { Trash2 } from "lucide-react";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  /** The thing being deleted, shown plainly under the title. */
  itemName?: string;
  /** One short line of consequence. */
  note?: string;
  /** Older callers pass the whole sentence here; it becomes the note. */
  message?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
  loading?: boolean;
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
  loading = false,
}: ConfirmDialogProps) {
  const consequence = note ?? message ?? "This can't be undone.";

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="pt-1">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f0a0a0]/10 text-[#f0a0a0]">
          <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
        </div>
        <h2 className="mt-4 text-[15px] font-semibold leading-6 text-[#e8ecf1]">{title}</h2>
        <p className="mt-1 text-[12.5px] leading-5 text-[#8fa0a6]">{consequence}</p>
        {itemName && (
          <p className="mt-3 truncate rounded-lg border border-white/[0.07] bg-white/[0.03] px-3 py-2 text-[13px] text-[#dce1d5]">
            {itemName}
          </p>
        )}
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-xl px-3.5 py-2 text-[13px] font-medium text-[#9baab0] transition-colors hover:bg-white/[0.05] hover:text-[#e8ecf1] disabled:opacity-50"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="rounded-xl bg-[#e0524d] px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#ec625d] disabled:opacity-60"
          >
            {loading ? "Deleting..." : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
