import type { StagePaletteDef } from '../types/music';

/**
 * Temas de palco fiéis ao Beatstar:
 * A pista curva de 3 linhas é SEMPRE branco-gelo / prata translúcida limpa;
 * o que muda são as luzes vibrantes do palco ao fundo/laterais e a barra luminosa das teclas!
 */
export const STAGE_PALETTES: StagePaletteDef[] = [
  {
    id: 'theme-studio-pop',
    name: 'Estúdio Clássico',
    description: 'Pista branco-gelo com palco transitando entre roxo, rosa, laranja e verde.',
    currency: 'free',
    price: 0,
    previewTop: '#EC4899',
    previewBottom: '#3B82F6',
    extremeColor: '#A855F7',
    stageColors: {
      INTRO: { bgLeft: '#5B21B6', bgRight: '#1D4ED8', bar: '#E2E8F0', glow: '#A78BFA' },
      'STAGE 2': { bgLeft: '#DB2777', bgRight: '#EA580C', bar: '#FB7185', glow: '#FDBA74' },
      'STAGE 3': { bgLeft: '#0284C7', bgRight: '#6366F1', bar: '#38BDF8', glow: '#7DD3FC' },
      'FINAL STAGE': { bgLeft: '#059669', bgRight: '#16A34A', bar: '#86EFAC', glow: '#4ADE80' },
    },
  },
  {
    id: 'theme-rose-neon',
    name: 'Rosa Neon Arena',
    description: 'Palco magenta e coral vibrante com brilho intenso nos acordes.',
    currency: 'pass',
    price: 0,
    previewTop: '#F43F5E',
    previewBottom: '#9D174D',
    extremeColor: '#F472B6',
    stageColors: {
      INTRO: { bgLeft: '#9D174D', bgRight: '#4C1D95', bar: '#F9A8D4', glow: '#EC4899' },
      'STAGE 2': { bgLeft: '#E11D48', bgRight: '#F97316', bar: '#FDA4AF', glow: '#FB7185' },
      'STAGE 3': { bgLeft: '#BE185D', bgRight: '#0284C7', bar: '#F472B6', glow: '#E879F9' },
      'FINAL STAGE': { bgLeft: '#DB2777', bgRight: '#10B981', bar: '#BBF7D0', glow: '#4ADE80' },
    },
  },
  {
    id: 'theme-sunset-gold',
    name: 'Laranja Pôr do Sol',
    description: 'Luz quente âmbar e dourada que acende o estágio na reta final.',
    currency: 'er',
    price: 900,
    previewTop: '#F97316',
    previewBottom: '#B45309',
    extremeColor: '#FACC15',
    stageColors: {
      INTRO: { bgLeft: '#9A3412', bgRight: '#1E3A8A', bar: '#FDE68A', glow: '#F59E0B' },
      'STAGE 2': { bgLeft: '#EA580C', bgRight: '#DB2777', bar: '#FDBA74', glow: '#FB923C' },
      'STAGE 3': { bgLeft: '#D97706', bgRight: '#B91C1C', bar: '#FCD34D', glow: '#FBBF24' },
      'FINAL STAGE': { bgLeft: '#15803D', bgRight: '#CA8A04', bar: '#FEF08A', glow: '#86EFAC' },
    },
  },
  {
    id: 'theme-sapphire-ice',
    name: 'Safira Glacial',
    description: 'Tons de azul-elétrico e prata luminosa de alta nitidez.',
    currency: 'er',
    price: 1200,
    previewTop: '#0EA5E9',
    previewBottom: '#1E3A8A',
    extremeColor: '#38BDF8',
    stageColors: {
      INTRO: { bgLeft: '#1E3A8A', bgRight: '#0369A1', bar: '#E0F2FE', glow: '#38BDF8' },
      'STAGE 2': { bgLeft: '#0284C7', bgRight: '#4338CA', bar: '#7DD3FC', glow: '#60A5FA' },
      'STAGE 3': { bgLeft: '#0891B2', bgRight: '#1D4ED8', bar: '#67E8F9', glow: '#22D3EE' },
      'FINAL STAGE': { bgLeft: '#0D9488', bgRight: '#16A34A', bar: '#A7F3D0', glow: '#4ADE80' },
    },
  },
  {
    id: 'theme-violet-extreme',
    name: 'Violeta Extreme',
    description: 'Contraste máximo roxo-elétrico criado para pontuações Diamante.',
    currency: 'er_premium',
    price: 45,
    previewTop: '#9333EA',
    previewBottom: '#312E81',
    extremeColor: '#C084FC',
    stageColors: {
      INTRO: { bgLeft: '#4C1D95', bgRight: '#1E1B4B', bar: '#DDD6FE', glow: '#A78BFA' },
      'STAGE 2': { bgLeft: '#7E22CE', bgRight: '#BE185D', bar: '#E879F9', glow: '#C084FC' },
      'STAGE 3': { bgLeft: '#6D28D9', bgRight: '#0284C7', bar: '#C4B5FD', glow: '#818CF8' },
      'FINAL STAGE': { bgLeft: '#059669', bgRight: '#6D28D9', bar: '#86EFAC', glow: '#34D399' },
    },
  },
  {
    id: 'theme-emerald-diamond',
    name: 'Esmeralda Diamante',
    description: 'Brilho verde-imperial de festa e reflexo cristalino.',
    currency: 'er_premium',
    price: 65,
    previewTop: '#10B981',
    previewBottom: '#064E3B',
    extremeColor: '#34D399',
    stageColors: {
      INTRO: { bgLeft: '#065F46', bgRight: '#1E3A8A', bar: '#A7F3D0', glow: '#34D399' },
      'STAGE 2': { bgLeft: '#047857', bgRight: '#0284C7', bar: '#6EE7B7', glow: '#10B981' },
      'STAGE 3': { bgLeft: '#059669', bgRight: '#CA8A04', bar: '#FEF08A', glow: '#4ADE80' },
      'FINAL STAGE': { bgLeft: '#16A34A', bgRight: '#0D9488', bar: '#FFFFFF', glow: '#86EFAC' },
    },
  },
];

export function getStagePaletteById(id: string): StagePaletteDef {
  return STAGE_PALETTES.find((t) => t.id === id) ?? STAGE_PALETTES[0];
}
