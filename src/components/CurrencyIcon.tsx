import { Gem } from 'lucide-react';

interface CurrencyIconProps {
  kind: 'er' | 'er_premium';
  size?: number;
  className?: string;
}

export function CurrencyIcon({ kind, size = 18, className = '' }: CurrencyIconProps) {
  if (kind === 'er_premium') {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#38BDF8] via-[#6366F1] to-[#EC4899] p-[2px] shadow-sm shrink-0 ${className}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <span className="flex h-full w-full items-center justify-center rounded-full bg-[#091843]/85">
          <Gem style={{ width: Math.max(10, size * 0.58), height: Math.max(10, size * 0.58) }} className="text-[#BAE6FD]" />
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-gradient-to-b from-[#FDE047] via-[#F59E0B] to-[#B45309] border border-[#FEF9C3]/80 shadow-sm shrink-0 font-display font-black text-[#451A03] leading-none ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(8, Math.round(size * 0.42)) }}
      aria-hidden="true"
    >
      E
    </span>
  );
}
