import { Medal, Star } from 'lucide-react';
import type { MedalType } from '../types/music';

interface StarMedalRowProps {
  stars: number;
  medal: MedalType;
  size?: 'sm' | 'md' | 'lg';
}

const MEDAL_STYLE: Record<
  Exclude<MedalType, 'none'>,
  { bg: string; border: string; text: string; label: string }
> = {
  gold: {
    bg: 'bg-gradient-to-b from-[#FEF08A] to-[#F59E0B]',
    border: 'border-[#B45309]',
    text: 'text-[#451A03]',
    label: 'Ouro',
  },
  platinum: {
    bg: 'bg-gradient-to-b from-[#FFFFFF] to-[#CBD5E1]',
    border: 'border-[#64748B]',
    text: 'text-[#0F172A]',
    label: 'Platina',
  },
  diamond: {
    bg: 'bg-gradient-to-b from-[#BAE6FD] to-[#0EA5E9]',
    border: 'border-[#0369A1]',
    text: 'text-white',
    label: 'Diamante',
  },
};

export function StarMedalRow({ stars, medal, size = 'sm' }: StarMedalRowProps) {
  const starSize = size === 'lg' ? 'w-7 h-7' : size === 'md' ? 'w-5 h-5' : 'w-3.5 h-3.5';
  const showMedal = medal !== 'none';
  const m = showMedal ? MEDAL_STYLE[medal] : null;

  return (
    <div className="inline-flex items-center gap-1">
      <div className="inline-flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((idx) => (
          <Star
            key={idx}
            className={`${starSize} ${
              idx <= stars
                ? 'fill-[#FACC15] text-[#C28706] drop-shadow-[0_1.5px_0_rgba(146,64,14,0.65)]'
                : 'fill-[#E2E8F0] text-[#94A3B8]'
            }`}
            strokeWidth={2.2}
          />
        ))}
      </div>
      {m && (
        <span
          className={`ml-1 inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 font-display text-[10px] font-black ${m.bg} ${m.border} ${m.text}`}
          title={m.label}
        >
          <Medal className="w-2.5 h-2.5" />
          {size !== 'sm' && <span>{m.label}</span>}
        </span>
      )}
    </div>
  );
}
