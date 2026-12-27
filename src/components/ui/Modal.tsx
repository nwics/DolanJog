import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  /** Sembunyikan judul secara visual bila isi sudah punya judul sendiri. */
  hideTitle?: boolean;
  variant?: "center" | "side";
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * Memakai <dialog> bawaan: fokus terkunci di dalam, Escape menutup, dan fokus
 * kembali ke pemicunya. Di ponsel, tarik gagangnya ke bawah untuk menutup.
 */
export function Modal({ title, hideTitle, variant = "center", onClose, footer, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const dragStart = useRef<number | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  const drag = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null || !ref.current) return;
    ref.current.style.transform = `translateY(${Math.max(0, e.clientY - dragStart.current)}px)`;
  };
  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null || !ref.current) return;
    const distance = e.clientY - dragStart.current;
    dragStart.current = null;
    ref.current.style.transform = "";
    if (e.type === "pointerup" && distance > 110) onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={`sheet is-${variant}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={`flex touch-none justify-center pb-1 pt-3 ${variant === "side" ? "lg:hidden" : "sm:hidden"}`}
        onPointerDown={(e) => {
          dragStart.current = e.clientY;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={drag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <span className="h-1 w-10 rounded-full bg-line-strong" />
      </div>
      <header className="flex items-center justify-between gap-4 border-b border-line px-5 py-2 sm:px-6">
        <h2 className={hideTitle ? "text-sm font-semibold text-ink-muted" : "font-display text-2xl font-medium"}>
          {title}
        </h2>
        <button type="button" className="icon-btn -mr-2" onClick={onClose} aria-label="Tutup">
          <X size={20} aria-hidden />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
      {footer && (
        <footer className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 sm:px-6">
          {footer}
        </footer>
      )}
    </dialog>
  );
}
