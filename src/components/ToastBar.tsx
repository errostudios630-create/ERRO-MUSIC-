interface ToastBarProps {
  message: string | null;
}

export function ToastBar({ message }: ToastBarProps) {
  if (!message) return null;
  return (
    <div
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] max-w-[92vw] sm:max-w-[420px] px-4 py-2.5 rounded-xl bg-white border-2 border-[#1EA1F2] text-xs font-display font-bold text-[#1E293B] shadow-[0_4px_0_rgba(12,114,181,0.45),0_10px_20px_rgba(8,42,74,0.28)] pointer-events-none text-center"
      style={{ marginTop: 'max(4px, var(--sat))' }}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}
