import { useRef, useState, type PointerEvent, type ReactNode } from "react";

export type Snap = "peek" | "half" | "full";
export const PEEK_HEIGHT = 84;

const HEIGHT: Record<Snap, string> = {
  peek: `${PEEK_HEIGHT}px`,
  half: "60%",
  full: "100%",
};

/** Bagian bawah peta yang tertutup sheet; `null` berarti tidak ada sheet. */
export function sheetInset(snap: Snap | null, height: number) {
  if (snap === null) return 0;
  return snap === "half" ? height * 0.6 : PEEK_HEIGHT;
}

interface BottomSheetProps {
  snap: Snap;
  onSnap: (snap: Snap) => void;
  title: ReactNode;
  /** Isi baru dimulai dari atas saat nilai ini berganti. */
  contentKey: string;
  children: ReactNode;
}

/** Sheet daftar di ponsel: tarik gagangnya, atau pakai tombol Daftar/Peta. */
export function BottomSheet({ snap, onSnap, title, contentKey, children }: BottomSheetProps) {
  const ref = useRef<HTMLElement>(null);
  const start = useRef<{ y: number; height: number } | null>(null);
  const [dragHeight, setDragHeight] = useState<number | null>(null);

  const release = (e: PointerEvent) => {
    const from = start.current;
    const max = ref.current?.parentElement?.clientHeight ?? 0;
    start.current = null;
    setDragHeight(null);
    if (!from || !max || Math.abs(from.y - e.clientY) < 8) return;
    const height = from.height + from.y - e.clientY;
    const points: [Snap, number][] = [["peek", PEEK_HEIGHT], ["half", max * 0.6], ["full", max]];
    points.sort((a, b) => Math.abs(a[1] - height) - Math.abs(b[1] - height));
    onSnap(points[0][0]);
  };

  // `inert` belum dikenal tipe React 18: isi yang tertutup tidak boleh terfokus.
  const hidden = snap === "peek" ? { inert: "" } : {};

  return (
    <section
      ref={ref}
      aria-label="Daftar"
      style={{ height: dragHeight ?? HEIGHT[snap] }}
      className={`absolute inset-x-0 bottom-0 z-10 flex max-h-full flex-col overflow-hidden bg-paper shadow-float ${
        snap === "full" && dragHeight === null ? "" : "rounded-t-3xl"
      } ${dragHeight === null ? "transition-[height] duration-300 ease-out" : ""}`}
    >
      <div
        className="shrink-0 cursor-grab touch-none select-none border-b border-line px-4 pb-3 pt-2.5"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          start.current = { y: e.clientY, height: ref.current!.clientHeight };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (start.current)
            setDragHeight(Math.max(PEEK_HEIGHT, start.current.height + start.current.y - e.clientY));
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <span className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-line-strong" />
        <div className="flex h-11 items-center justify-between gap-3">
          <div className="min-w-0 truncate font-semibold tabular-nums">{title}</div>
          <div className="flex rounded-full bg-paper-sunk p-1" role="group" aria-label="Tampilan">
            {(["full", "peek"] as const).map((target) => (
              <button
                key={target}
                type="button"
                aria-pressed={target === "peek" ? snap === "peek" : snap !== "peek"}
                onClick={() => onSnap(target)}
                className="h-9 rounded-full px-4 text-sm font-semibold text-ink-muted aria-pressed:bg-paper aria-pressed:text-ink aria-pressed:shadow-card"
              >
                {target === "full" ? "Daftar" : "Peta"}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div key={contentKey} className="min-h-0 flex-1 overflow-y-auto overscroll-contain" {...hidden}>
        {children}
      </div>
    </section>
  );
}
