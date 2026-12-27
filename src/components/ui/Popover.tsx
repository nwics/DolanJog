import { useEffect, useRef, type ReactNode } from "react";

interface PopoverProps {
  label: string;
  value: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  align?: "left" | "right";
  children: ReactNode;
}

/** Segmen pada pill pencarian yang membuka panel isian. */
export function SegmentPopover({ label, value, open, onOpenChange, align = "left", children }: PopoverProps) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) onOpenChange(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      onOpenChange(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onOpenChange]);

  return (
    <div ref={root} className="relative min-w-0 flex-1">
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        onClick={() => onOpenChange(!open)}
        className={`w-full rounded-full px-4 py-1.5 text-left transition-colors hover:bg-paper-sunk ${open ? "bg-paper-sunk" : ""}`}
      >
        <span className="block text-xs text-ink-muted">{label}</span>
        <span className="block truncate text-sm font-semibold tabular-nums">{value}</span>
      </button>
      {open && (
        <div
          className={`absolute top-full z-30 mt-3 w-80 rounded-3xl border border-line bg-paper p-5 shadow-float ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}
