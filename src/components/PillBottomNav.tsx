import { Box, Music2, Settings, ShoppingBag, Ticket } from 'lucide-react';
import type { LobbyTab } from '../types/music';

interface PillBottomNavProps {
  activeTab: LobbyTab;
  onSelect: (tab: LobbyTab) => void;
  hasClaimablePass?: boolean;
}

const ITEMS: Array<{ id: LobbyTab; label: string; icon: typeof Box }> = [
  { id: 'boxes', label: 'BOXES', icon: Box },
  { id: 'songs', label: 'SONGS', icon: Music2 },
  { id: 'pass', label: 'PASSE', icon: Ticket },
  { id: 'store', label: 'LOJA', icon: ShoppingBag },
  { id: 'config', label: 'CONFIG', icon: Settings },
];

export function PillBottomNav({ activeTab, onSelect, hasClaimablePass = false }: PillBottomNavProps) {
  return (
    <nav
      className="shrink-0 w-full pb-safe pl-safe pr-safe border-t-2 border-white bg-[#e6ecf2] shadow-[0_-4px_14px_rgba(8,42,74,0.18)] z-30"
      aria-label="Navegação principal"
    >
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-1.5 px-2.5 pt-2 pb-1">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 px-1.5 text-[10px] font-display font-extrabold tracking-wide whitespace-nowrap bs-nav-pill ${
                active ? 'bs-nav-pill-active -translate-y-0.5' : ''
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full leading-none">{item.label}</span>
              {item.id === 'pass' && hasClaimablePass && !active && (
                <span
                  className="absolute -top-1 -right-0.5 h-3 w-3 rounded-full bg-[#1DC871] border-2 border-white shadow"
                  aria-label="Recompensa disponível"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
