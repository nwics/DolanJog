export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-line-strong p-5">
      <p className="font-semibold">{message}</p>
      <button type="button" className="btn btn-quiet mt-3" onClick={onRetry}>
        Coba lagi
      </button>
    </div>
  );
}
