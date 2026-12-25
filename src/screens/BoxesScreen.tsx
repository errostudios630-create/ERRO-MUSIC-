import { ChevronRight, Gift, Star } from 'lucide-react';
import { GENRE_BOXES } from '../data/boxesData';
import { JOURNEY_XP_STEP } from '../data/constants';
import type { SaveData, SongCatalogItem, SongGenre } from '../types/music';

interface BoxesScreenProps {
  save: SaveData;
  songs: SongCatalogItem[];
  onOpenRewards: () => void;
  onOpenGenre: (genre: SongGenre) => void;
}

export function BoxesScreen({ save, songs, onOpenRewards, onOpenGenre }: BoxesScreenProps) {
  const journeyProgress = save.journeyXp % JOURNEY_XP_STEP;
  const journeyRatio = Math.min(100, Math.round((journeyProgress / JOURNEY_XP_STEP) * 100));
  const pendingRewards = Math.max(0, Math.floor(save.journeyXp / JOURNEY_XP_STEP) - save.journeyClaims);

  return (
    <div className="app-scroll h-full w-full px-3.5 sm:px-6 py-4">
      <div className="mx-auto max-w-5xl space-y-4 pb-6">
        {/* Journey Progress Card linking to Choose Reward */}
        <button
          type="button"
          onClick={onOpenRewards}
          className="ui-panel w-full flex items-center gap-3.5 p-3.5 text-left transition active:translate-y-[2px]"
        >
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-white shadow-md ${
              pendingRewards > 0
                ? 'bg-gradient-to-b from-[#32da84] to-[#16b062] text-white'
                : 'bg-gradient-to-b from-[#42b8ff] to-[#118edb] text-white'
            }`}
          >
            <Gift className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-black tracking-wide uppercase text-[#1E293B]">
                {pendingRewards > 0 ? `Escolher Recompensa (${pendingRewards})` : 'Jornada ERROSTUDIOS'}
              </span>
              <span className="font-tabular text-xs font-extrabold text-[#526071]">
                {journeyProgress}/{JOURNEY_XP_STEP} XP
              </span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-[#cbd5e1] border border-[#94a3b8]">
              <div
                className={`h-full rounded-full transition-all ${
                  pendingRewards > 0
                    ? 'bg-gradient-to-r from-[#1dc871] to-[#84cc16]'
                    : 'bg-gradient-to-r from-[#1ea1f2] to-[#38bdf8]'
                }`}
                style={{ width: `${pendingRewards > 0 ? 100 : journeyRatio}%` }}
              />
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#64748b] shrink-0" />
        </button>

        <div className="px-0.5">
          <h2 className="font-display text-xl sm:text-2xl font-black tracking-tight uppercase text-white drop-shadow-[0_2px_0_rgba(12,66,107,0.5)]">
            Boxes
          </h2>
          <p className="text-xs font-semibold text-white/90">
            Escolha um gênero para ver e tocar as músicas
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {GENRE_BOXES.map((box) => {
            const boxSongs = songs.filter((s) => s.genre === box.genre);
            const cleared = boxSongs.filter((s) => save.songRecords[s.id]?.cleared).length;
            const stars = boxSongs.reduce((acc, s) => acc + (save.songRecords[s.id]?.bestStars ?? 0), 0);
            const maxStars = boxSongs.length * 5;

            return (
              <div
                key={box.id}
                className="relative rounded-2xl bs-box-gloss border-2 border-white shadow-[0_0_0_2px_rgba(15,76,122,0.28),0_6px_0_rgba(12,66,107,0.38),0_12px_20px_rgba(0,0,0,0.2)] transition active:translate-y-[3px]"
                style={{
                  background: `linear-gradient(155deg, ${box.gradientTop} 0%, ${box.gradientBottom} 100%)`,
                }}
              >
                <button
                  type="button"
                  onClick={() => onOpenGenre(box.genre)}
                  className="relative z-10 w-full h-full flex flex-col justify-between p-3.5 text-left"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-xl overflow-hidden border-2 border-white shadow-md bg-black/15">
                      <img
                        src={box.coverUrl}
                        alt={box.label}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-tabular font-black text-white drop-shadow-[0_1.5px_0_rgba(0,0,0,0.4)]">
                      <Star className="w-3.5 h-3.5 fill-[#FACC15] text-[#C28706]" />
                      {stars}/{maxStars}
                    </span>
                  </div>

                  <div className="mt-3">
                    <h3 className="font-display text-lg sm:text-xl font-black tracking-tight text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.35)]">
                      {box.label}
                    </h3>
                    <p className="text-[11px] text-white/95 line-clamp-1 mt-0.5 font-semibold drop-shadow-[0_1px_0_rgba(0,0,0,0.25)]">
                      {boxSongs.length === 0
                        ? 'Em breve'
                        : `${boxSongs.length} faixa${boxSongs.length > 1 ? 's' : ''} · ${cleared} concluída${cleared !== 1 ? 's' : ''}`}
                    </p>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
