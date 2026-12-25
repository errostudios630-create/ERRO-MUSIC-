import { useEffect, useRef } from 'react';
import { Check, X } from 'lucide-react';
import { HIGHWAY_SKINS, getProceduralSkinCanvas } from '../data/highwaySkins';
import type { HighwaySkinDef } from '../types/music';

interface SkinThumbProps {
  skin: HighwaySkinDef;
}

function SkinThumb({ skin }: SkinThumbProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (skin.kind !== 'procedural' || !ref.current) return;
    const src = getProceduralSkinCanvas(skin.id);
    if (!src) return;
    const ctx = ref.current.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, ref.current.width, ref.current.height);
    ctx.drawImage(src, 0, 0, src.width, src.height * 0.65, 0, 0, ref.current.width, ref.current.height);
  }, [skin]);

  if (skin.kind === 'image' && skin.imageUrl) {
    return (
      <img
        src={skin.imageUrl}
        alt={skin.name}
        className="h-20 w-full object-cover rounded-lg border border-black/15"
      />
    );
  }

  if (skin.kind === 'classic') {
    return (
      <div
        className="h-20 w-full rounded-lg border border-[#cbd5e1] flex items-center justify-around px-2"
        style={{ background: skin.previewBg }}
      >
        <div className="h-full w-px bg-slate-400/50" />
        <div className="h-full w-px bg-slate-400/50" />
      </div>
    );
  }

  return (
    <canvas
      ref={ref}
      width={120}
      height={88}
      className="h-20 w-full rounded-lg border border-black/20 object-cover"
    />
  );
}

interface HighwaySkinPickerModalProps {
  open: boolean;
  selectedSkinId: string;
  onSelect: (skinId: string) => void;
  onClose: () => void;
}

export function HighwaySkinPickerModal({
  open,
  selectedSkinId,
  onSelect,
  onClose,
}: HighwaySkinPickerModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-[#0f3454]/70 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative ui-panel w-full max-w-2xl max-h-[86dvh] flex flex-col overflow-visible">
        <button
          type="button"
          onClick={onClose}
          className="ui-close-btn absolute -top-3 -right-3 z-10 flex h-9 w-9 items-center justify-center"
          aria-label="Fechar"
        >
          <X className="w-4 h-4 stroke-[3]" />
        </button>

        <div className="ui-header-blue rounded-t-[16px] px-4 py-3 shrink-0">
          <h3 className="font-display text-base font-black uppercase">
            Estilos da Esteira (30 Skins)
          </h3>
          <p className="text-[11px] font-semibold text-white/90">
            Todas rolam em sincronia vertical com as notas · escolha salva automaticamente
          </p>
        </div>

        <div className="app-scroll flex-1 p-3 sm:p-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
            {HIGHWAY_SKINS.map((skin) => {
              const active = skin.id === selectedSkinId;
              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => onSelect(skin.id)}
                  className={`relative rounded-xl p-2 text-left border-2 transition ${
                    active
                      ? 'bg-[#e0f2fe] border-[#1EA1F2] ring-2 ring-[#FACC15]'
                      : 'bg-white border-[#cbd5e1] hover:border-[#1EA1F2]'
                  }`}
                >
                  <SkinThumb skin={skin} />
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <span className="font-tabular text-[10px] font-black text-[#0C72B5]">
                      #{String(skin.number).padStart(2, '0')}
                    </span>
                    {active && (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1DC871] text-white">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-display font-extrabold text-[#1E293B] leading-tight truncate">
                    {skin.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
