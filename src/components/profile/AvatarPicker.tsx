"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, RotateCw, X } from "lucide-react";
import toast from "react-hot-toast";
import { DefaultAvatar } from "@/components/ui/DefaultAvatar";

const OUT = 512; // saved avatar size

interface Props {
  value: string;
  name: string;
  onChange: (url: string) => void;
  /** Clears the stored photo and drops the avatar back to the default. */
  onRemove?: () => void;
}

type Shot = { el: HTMLImageElement; w: number; h: number };

export function AvatarPicker({ value, name, onChange, onRemove }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [box, setBox] = useState(320);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [center, setCenter] = useState({ cx: 160, cy: 160 });
  const [busy, setBusy] = useState(false);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number; mx: number; my: number; cx: number; cy: number } | null>(null);
  const drag = useRef<{ px: number; py: number; cx: number; cy: number } | null>(null);

  const base = shot ? Math.max(box / (rot % 180 ? shot.h : shot.w), box / (rot % 180 ? shot.w : shot.h)) : 1;
  const scale = base * zoom;
  const iw = shot ? shot.w * scale : 0;
  const ih = shot ? shot.h * scale : 0;
  const bw = rot % 180 ? ih : iw;
  const bh = rot % 180 ? iw : ih;

  const clamp = useCallback(
    (cx: number, cy: number, w: number, h: number, size: number) => ({
      cx: Math.min(w / 2, Math.max(size - w / 2, cx)),
      cy: Math.min(h / 2, Math.max(size - h / 2, cy)),
    }),
    []
  );

  useEffect(() => {
    return () => { if (src) URL.revokeObjectURL(src); };
  }, [src]);

  const draw = useCallback(
    (canvas: HTMLCanvasElement, size: number) => {
      if (!shot) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const f = size / box;
      ctx.save();
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "#0b1020";
      ctx.fillRect(0, 0, size, size);
      ctx.translate(size / 2, size / 2);
      ctx.scale(f, f);
      ctx.translate(-box / 2, -box / 2);
      ctx.translate(center.cx, center.cy);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(shot.el, -iw / 2, -ih / 2, iw, ih);
      ctx.restore();
    },
    [shot, box, center, rot, iw, ih]
  );

  // live round preview
  useEffect(() => {
    if (previewRef.current && shot) draw(previewRef.current, 96);
  }, [draw, shot]);

  const openCrop = (url: string) => {
    const img = new Image();
    img.onload = () => {
      const size = Math.min(Math.max(window.innerWidth - 48, 240), 340);
      setBox(size);
      setShot({ el: img, w: img.naturalWidth, h: img.naturalHeight });
      setZoom(1);
      setRot(0);
      setCenter({ cx: size / 2, cy: size / 2 });
      setSrc(url);
    };
    img.onerror = () => { toast.error("That file could not be opened as an image"); URL.revokeObjectURL(url); };
    img.src = url;
  };

  const pickFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) { toast.error("Pick an image from your gallery"); return; }
    if (file.size > 12 * 1024 * 1024) { toast.error("That photo is too large. Pick one under 12 MB."); return; }
    openCrop(URL.createObjectURL(file));
    if (inputRef.current) inputRef.current.value = "";
  };

  const close = () => {
    setShot(null);
    if (src) URL.revokeObjectURL(src);
    setSrc(null);
    setZoom(1);
    setRot(0);
    pointers.current.clear();
    pinch.current = null;
    drag.current = null;
  };

  const zoomTo = (next: number) => {
    if (!shot) return;
    const z = Math.min(3, Math.max(1, next));
    setZoom(z);
    const s = base * z;
    const nbw = rot % 180 ? shot.h * s : shot.w * s;
    const nbh = rot % 180 ? shot.w * s : shot.h * s;
    setCenter((c) => clamp(c.cx, c.cy, nbw, nbh, box));
  };

  const rotate = () => {
    if (!shot) return;
    const next = (rot + 90) % 360;
    setRot(next);
    const nbw = next % 180 ? ih : iw;
    const nbh = next % 180 ? iw : ih;
    setCenter((c) => clamp(c.cx, c.cy, nbw, nbh, box));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* synthetic events */ }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      drag.current = { px: e.clientX, py: e.clientY, cx: center.cx, cy: center.cy };
      pinch.current = null;
    } else if (pointers.current.size === 2) {
      const [a, b] = Array.from(pointers.current.values());
      pinch.current = {
        dist: Math.hypot(a.x - b.x, a.y - b.y),
        zoom,
        mx: (a.x + b.x) / 2,
        my: (a.y + b.y) / 2,
        cx: center.cx,
        cy: center.cy,
      };
      drag.current = null;
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size >= 2 && pinch.current && shot) {
      const [a, b] = Array.from(pointers.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const ratio = pinch.current.dist > 0 ? dist / pinch.current.dist : 1;
      const z = Math.min(3, Math.max(1, pinch.current.zoom * ratio));
      const s = base * z;
      const nbw = rot % 180 ? shot.h * s : shot.w * s;
      const nbh = rot % 180 ? shot.w * s : shot.h * s;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      setZoom(z);
      setCenter(clamp(pinch.current.cx + (mx - pinch.current.mx), pinch.current.cy + (my - pinch.current.my), nbw, nbh, box));
      return;
    }

    if (drag.current && shot) {
      const dx = e.clientX - drag.current.px;
      const dy = e.clientY - drag.current.py;
      setCenter(clamp(drag.current.cx + dx, drag.current.cy + dy, bw, bh, box));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) drag.current = null;
  };

  const done = async () => {
    if (!shot) return;
    setBusy(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = OUT;
      canvas.height = OUT;
      draw(canvas, OUT);
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.9));
      if (!blob) throw new Error("Could not crop that image");

      const body = new FormData();
      body.append("file", new File([blob], "avatar.jpg", { type: "image/jpeg" }));
      const res = await fetch("/api/profile/avatar", { method: "POST", body });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed");

      onChange(data.url);
      toast.success("Photo ready. Save changes to keep it.");
      close();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save that photo");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <span className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">Profile photo</span>
      <div className="flex items-center gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={name} className="h-14 w-14 shrink-0 rounded-full object-cover ring-1 ring-[color-mix(in_srgb,var(--line)_15%,transparent)]" />
        ) : (
          <DefaultAvatar className="h-14 w-14 shrink-0 ring-1 ring-[color-mix(in_srgb,var(--line)_10%,transparent)]" />
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg border border-[color-mix(in_srgb,var(--line)_15%,transparent)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-colors hover:border-[color-mix(in_srgb,var(--accent)_50%,transparent)] hover:text-[var(--text-white)]"
            >
              {value ? "Change photo" : "Choose photo"}
            </button>
            {value && onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="rounded-lg border border-[color-mix(in_srgb,var(--line)_15%,transparent)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted-3)] transition-colors hover:border-[color-mix(in_srgb,var(--danger,#ef4444)_45%,transparent)] hover:text-[var(--danger,#ef4444)]"
              >
                Remove photo
              </button>
            )}
          </div>
          <p className="mt-1.5 text-[11px] leading-4 text-[var(--text-dim-2)]">From your gallery. You can crop it before saving.</p>
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />

      {src && shot && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-deep)]">
          <div className="flex items-center justify-between px-4 py-3">
            <button type="button" aria-label="Cancel crop" onClick={close} className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-white)]">
              <X className="h-5 w-5" />
            </button>
            <p className="text-sm font-semibold text-[var(--text)]">Crop photo</p>
            <span className="w-7" />
          </div>

          <div
            className="relative flex flex-1 touch-none items-center justify-center overflow-hidden"
            style={{ minHeight: 0 }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="pointer-events-none relative" style={{ width: box, height: box, maxWidth: "88vw", maxHeight: "88vw" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt="Crop preview"
                draggable={false}
                className="absolute select-none"
                style={{
                  left: center.cx - iw / 2,
                  top: center.cy - ih / 2,
                  width: iw,
                  height: ih,
                  maxWidth: "none",
                  maxHeight: "none",
                  transform: `rotate(${rot}deg)`,
                  transformOrigin: "center center",
                }}
              />
              <div className="absolute inset-0" style={{ boxShadow: "0 0 0 2000px rgba(0,0,0,0.62)" }} />
              <div className="absolute inset-0 ring-1 ring-inset ring-[color-mix(in_srgb,var(--line)_70%,transparent)]" />
              <div className="absolute bottom-3 left-3 h-12 w-12 overflow-hidden rounded-full ring-2 ring-[color-mix(in_srgb,var(--line)_85%,transparent)]">
                <canvas ref={previewRef} width={96} height={96} className="h-full w-full" />
              </div>
            </div>
          </div>

          <div className="px-5 pb-2 pt-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Rotate photo"
                onClick={rotate}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--line)_15%,transparent)] text-[var(--text)] transition-colors hover:border-[color-mix(in_srgb,var(--accent)_50%,transparent)] hover:text-[var(--text-white)]"
              >
                <RotateCw className="h-4 w-4" />
              </button>
              <input
                type="range"
                min={1}
                max={3}
                step={0.01}
                value={zoom}
                onChange={(e) => zoomTo(Number(e.target.value))}
                className="w-full accent-[#36D2FF]"
                aria-label="Zoom"
              />
            </div>
            <div className="mt-3 flex items-center justify-between pb-3">
              <button type="button" onClick={close} className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-white)]">
                Cancel
              </button>
              <button
                type="button"
                onClick={done}
                disabled={busy}
                className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-[var(--accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />} Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
