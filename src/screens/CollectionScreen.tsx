import { useMemo, useState } from 'react';
import { Gauge, Loader2, Medal, Palette, Play, Star } from 'lucide-react';
import { HighwaySkinPickerModal } from '../components/HighwaySkinPickerModal';
import { StarMedalRow } from '../components/StarMedalRow';
import { GENRE_COVERS } from '../data/constants';
import { getHighwaySkinById } from '../data/highwaySkins';
import { formatDuration } from '../data/songsCatalog';
import type {
  DifficultyLevel,
  GameSettings,
  LaneCount,
  SaveData,
  SongCatalogItem,
  SongGenre,
} from '../types/music';

interface CollectionScreenProps {
  songs: SongCatalogItem[];
  save: SaveData;
  settings: GameSettings;
  initialGenreFilter: SongGenre | 'ALL';
  loadingSongId: string | null;
  onPlaySong: (song: SongCatalogItem, speedMultiplier: number) => void;
  onClearGenreFilter: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
}

const GENRE_FILTERS: Array<SongGenre | 'ALL'> = [
  'ALL',
  'POP',
  'ROCK',
  'ELECTRONIC',
  'HIP HOP',
  'ALTERNATIVE',
  'BRASIL',
];

const DIFF_TEXT: Record<DifficultyLevel, string> = {
  Normal: 'text-[#0284C7]',
  Hard: 'text-[#EA580C]',
  Extreme: 'text-[#9333EA]',
};

const SPEEDS = [1, 1.15, 1.3];
const LANE_OPTIONS: LaneCount[] = [3, 4, 5, 6];

export function CollectionScreen({
  songs,
  save,
  settings,
  initialGenreFilter,
  loadingSongId,
  onPlaySong,
  onClearGenreFilter,
  onUpdateSettings,
}: CollectionScreenProps) {
  const [genreFilter, setGenreFilter] = useState<SongGenre | 'ALL'>(initialGenreFilter);
  const [diffFilter, setDiffFilter] = useState<DifficultyLevel | 'ALL'>('ALL');
  const [selectedId, setSelectedId] = useState<string>(songs[0]?.id ?? '');
  const [speedBySong, setSpeedBySong] = useState<Record<string, number>>({});
  const [skinPickerOpen, setSkinPickerOpen] = useState(false);

  const currentSkin = getHighwaySkinById(settings.highwaySkinId);

  const effectiveGenre =
    initialGenreFilter !== 'ALL' && genreFilter === 'ALL' ? initialGenreFilter : genreFilter;

  const filtered = useMemo(() => {
    return songs.filter((s) => {
      if (effectiveGenre !== 'ALL' && s.genre !== effectiveGenre) return false;
      if (diffFilter !== 'ALL' && s.difficulty !== diffFilter) return false;
      return true;
    });
  }, [songs, effectiveGenre, diffFilter]);

  const totalStats = useMemo(() => {
    let stars = 0;
    let medals = 0;
    songs.forEach((s) => {
      const r = save.songRecords[s.id];
      if (!r) return;
      stars += r.bestStars;
      if (r.bestMedal !== 'none') medals++;
    });
    return { stars, maxStars: songs.length * 5, medals };
  }, [songs, save.songRecords]);

  const activeSong = filtered.find((s) => s.id === selectedId) ?? filtered[0] ?? null;

  const handlePickGenre = (g: SongGenre | 'ALL') => {
    setGenreFilter(g);
    if (g === 'ALL') onClearGenreFilter();
  };

  return (
    <div className="app-scroll h-full w-full px-3.5 sm:px-6 py-4">
      <div className="mx-auto max-w-6xl space-y-4 pb-8">
        {/* Top Summary Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-black tracking-tight uppercase text-white drop-shadow-[0_2px_0_rgba(12,66,107,0.5)]">
              Songs
            </h2>
            <p className="text-xs font-semibold text-white/90">
              {songs.length} faixas reais · toque para jogar agora
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-tabular font-black text-white drop-shadow-[0_1.5px_0_rgba(12,66,107,0.55)]">
            <span className="inline-flex items-center gap-1">
              <Star className="w-4 h-4 fill-[#FACC15] text-[#C28706]" />
              {totalStats.stars}/{totalStats.maxStars}
            </span>
            <span aria-hidden="true" className="text-white/60">
              ·
            </span>
            <span className="inline-flex items-center gap-1">
              <Medal className="w-4 h-4 text-[#FEF08A]" />
              {totalStats.medals} medalhas
            </span>
          </div>
        </div>

        {/* Interactive Genre & Difficulty Filter Controls */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {GENRE_FILTERS.map((g) => {
              const active = effectiveGenre === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => handlePickGenre(g)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 font-display text-[11px] font-extrabold uppercase whitespace-nowrap transition ${
                    active ? 'bs-btn-gold' : 'bs-btn-secondary'
                  }`}
                >
                  {g === 'ALL' ? 'Todas' : g}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['ALL', 'Normal', 'Hard', 'Extreme'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDiffFilter(d)}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-display font-bold uppercase whitespace-nowrap transition ${
                    diffFilter === d
                      ? 'bg-[#156ca8] text-white border-2 border-white shadow-sm'
                      : 'bg-white/20 text-white border border-white/40 hover:bg-white/30'
                  }`}
                >
                  {d === 'ALL' ? 'Qualquer nível' : d}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1 rounded-xl bg-white/15 border border-white/35 p-1">
                <span className="px-1.5 text-[10px] font-display font-black uppercase text-white/95">
                  Linhas:
                </span>
                {LANE_OPTIONS.map((count) => {
                  const active = settings.laneCount === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onUpdateSettings({ laneCount: count })}
                      className={`min-w-[26px] rounded-lg px-2 py-0.5 font-tabular text-[11px] font-black transition ${
                        active ? 'bs-btn-gold' : 'bg-white/20 text-white hover:bg-white/30'
                      }`}
                    >
                      {count}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setSkinPickerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 font-display text-[10px] font-black uppercase bs-btn-secondary"
              >
                <Palette className="w-3.5 h-3.5 text-[#1EA1F2]" />
                <span className="max-w-[140px] truncate">
                  Esteira #{String(currentSkin.number).padStart(2, '0')} · {currentSkin.name}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Split Layout: List + Desktop Detail Card */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
          <div className="space-y-2.5">
            {filtered.length === 0 ? (
              <div className="ui-panel p-8 text-center text-sm font-semibold text-[#526071]">
                Nenhuma faixa neste filtro ainda.
              </div>
            ) : (
              filtered.map((song) => {
                const record = save.songRecords[song.id];
                const speed = speedBySong[song.id] ?? 1;
                const isLoading = loadingSongId === song.id;
                const isSelected = activeSong?.id === song.id;
                return (
                  <div
                    key={song.id}
                    onClick={() => setSelectedId(song.id)}
                    className={`ui-panel flex items-center gap-3 p-3 transition cursor-pointer ${
                      isSelected ? 'ring-2 ring-[#FACC15]' : ''
                    }`}
                  >
                    <img
                      src={song.coverUrl || GENRE_COVERS[song.genre]}
                      alt={song.title}
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 sm:h-16 sm:w-16 rounded-xl object-cover border-2 border-white shadow shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-sm sm:text-base font-black leading-tight text-[#1E293B] truncate">
                        {song.title}
                      </h3>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-semibold text-[#526071]">
                        <span className={`font-extrabold ${DIFF_TEXT[song.difficulty]}`}>
                          {song.difficulty}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{song.genre}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-tabular">{formatDuration(song.durationSec)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-tabular">{song.fileSizeMb.toFixed(1)} MB</span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2.5">
                        <StarMedalRow
                          stars={record?.bestStars ?? 0}
                          medal={record?.bestMedal ?? 'none'}
                        />
                        {record && (
                          <span className="text-[10px] font-tabular font-bold text-[#64748B]">
                            {record.bestScore.toLocaleString('pt-BR')} pts
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={Boolean(loadingSongId)}
                        onClick={(e) => {
                          e.stopPropagation();
                          onPlaySong(song, speed);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-display text-xs font-black uppercase bs-btn-primary disabled:opacity-60"
                      >
                        {isLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-white" />
                        )}
                        <span>{isLoading ? 'Lendo' : 'Tocar'}</span>
                      </button>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        {SPEEDS.map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            onClick={() =>
                              setSpeedBySong((prev) => ({ ...prev, [song.id]: sp }))
                            }
                            className={`rounded-md px-1.5 py-0.5 font-tabular text-[9px] font-extrabold border transition ${
                              speed === sp
                                ? 'bg-[#1EA1F2] text-white border-[#0C72B5]'
                                : 'bg-white text-[#526071] border-[#CBD5E1]'
                            }`}
                          >
                            {sp}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Detail Sidebar */}
          {activeSong && (
            <aside className="hidden lg:block sticky top-4 ui-panel overflow-hidden">
              <div className="ui-header-blue px-4 py-2.5">
                <h3 className="font-display text-base font-black truncate">{activeSong.title}</h3>
                <p className="text-[11px] text-white/90 font-semibold">
                  {activeSong.artist} · {activeSong.genre}
                </p>
              </div>
              <div className="p-4 space-y-4">
                <img
                  src={activeSong.coverUrl || GENRE_COVERS[activeSong.genre]}
                  alt={activeSong.title}
                  referrerPolicy="no-referrer"
                  className="w-full aspect-square rounded-xl object-cover border-2 border-white shadow-md"
                />
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="ui-inset p-2">
                    <div className="text-[9px] uppercase text-[#64748B] font-bold">BPM</div>
                    <div className="font-tabular text-sm font-black text-[#1E293B]">
                      {activeSong.bpm}
                    </div>
                  </div>
                  <div className="ui-inset p-2">
                    <div className="text-[9px] uppercase text-[#64748B] font-bold">Duração</div>
                    <div className="font-tabular text-sm font-black text-[#1E293B]">
                      {formatDuration(activeSong.durationSec)}
                    </div>
                  </div>
                  <div className="ui-inset p-2">
                    <div className="text-[9px] uppercase text-[#64748B] font-bold">Tamanho</div>
                    <div className="font-tabular text-sm font-black text-[#1E293B]">
                      {activeSong.fileSizeMb.toFixed(1)} MB
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-[#334155]">
                  <span className="inline-flex items-center gap-1 font-bold">
                    <Gauge className="w-3.5 h-3.5 text-[#1EA1F2]" />
                    Velocidade
                  </span>
                  <div className="flex items-center gap-1">
                    {SPEEDS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() =>
                          setSpeedBySong((prev) => ({ ...prev, [activeSong.id]: sp }))
                        }
                        className={`rounded-lg px-2 py-1 font-tabular text-[11px] font-bold border ${
                          (speedBySong[activeSong.id] ?? 1) === sp
                            ? 'bg-[#1EA1F2] text-white border-[#0C72B5]'
                            : 'bg-white text-[#526071] border-[#CBD5E1]'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(loadingSongId)}
                  onClick={() => onPlaySong(activeSong, speedBySong[activeSong.id] ?? 1)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-black uppercase bs-btn-primary disabled:opacity-60"
                >
                  {loadingSongId === activeSong.id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Play className="w-4 h-4 fill-white" />
                  )}
                  <span>{loadingSongId === activeSong.id ? 'Carregando...' : 'Tocar Agora'}</span>
                </button>
              </div>
            </aside>
          )}
        </div>
      </div>

      <HighwaySkinPickerModal
        open={skinPickerOpen}
        selectedSkinId={settings.highwaySkinId}
        onSelect={(skinId) => onUpdateSettings({ highwaySkinId: skinId })}
        onClose={() => setSkinPickerOpen(false)}
      />
    </div>
  );
}
