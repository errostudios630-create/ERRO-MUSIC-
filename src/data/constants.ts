import type { DifficultyLevel, MedalType, StageName } from '../types/music';
import splashHeroImg from '../assets/images/erro_music_splash_hero_1798187642490.jpg';
import popCoverImg from '../assets/images/genre_pop_cover_1798187643507.jpg';
import rockCoverImg from '../assets/images/genre_rock_cover_1798187643965.jpg';
import electronicCoverImg from '../assets/images/genre_electronic_cover_1798187643781.jpg';
import hiphopCoverImg from '../assets/images/genre_hiphop_cover_1798187645993.jpg';
import altCoverImg from '../assets/images/cover_etude_crimson_1798167677945.jpg';
import brasilCoverImg from '../assets/images/genre_brasil_cover_1798187646875.jpg';

export const APP_NAME = 'ERRO MUSIC';
export const STUDIO_BRAND = 'ERROSTUDIOS';
export const STUDIO_SUBBRAND = 'E-ro Studios';
export const CREATOR_CREDIT = 'Gabriel Vianna de Assis (ERROHARKER)';
export const ANDROID_APP_ID = 'com.errostudios.erotiles';

export const SAVE_STORAGE_KEY = 'erro_music_save_v2';
export const IDB_NAME = 'erro_music_library_v1';

export const ER_PREMIUM_TO_ER_RATE = 100;
export const PASS_XP_PER_PAGE = 200;
export const ACCOUNT_XP_PER_LEVEL = 500;
export const JOURNEY_XP_STEP = 350;

export const FREE_PASS_TOTAL_PAGES = 50;
export const PREMIUM_PASS_TOTAL_PAGES = 150;
export const EXPECTED_FREE_PASS_ER_PREMIUM = 200;
export const EXPECTED_PREMIUM_PASS_ER_PREMIUM = 400;
export const PASS_PREMIUM_PRICE_ER_PREMIUM = 120;
export const PASS_PREMIUM_PRICE_BRL = 'R$ 19,90';

export const STAGE_SEQUENCE: StageName[] = ['INTRO', 'STAGE 2', 'STAGE 3', 'FINAL STAGE'];

/**
 * Atraso inicial (em milissegundos) antes de a primeira nota cruzar a barra PERFECT.
 * Padrão: 4000 (4 segundos). Ajuste para 40000 se desejar 40 segundos de preparação.
 */
export const START_DELAY_MS = 4000;

export const DIFFICULTY_SPEED_FACTOR: Record<DifficultyLevel, number> = {
  Normal: 1.0,
  Hard: 1.18,
  Extreme: 1.36,
};

export const DIFFICULTY_MAX_SCORE: Record<DifficultyLevel, number> = {
  Normal: 50000,
  Hard: 75000,
  Extreme: 100000,
};

export function computeStarsAndMedal(
  score: number,
  difficulty: DifficultyLevel,
  cleared: boolean
): { stars: number; medal: MedalType } {
  const max = DIFFICULTY_MAX_SCORE[difficulty];
  const ratio = score / Math.max(1, max);
  let stars = 0;
  if (ratio >= 0.92) stars = 5;
  else if (ratio >= 0.75) stars = 4;
  else if (ratio >= 0.56) stars = 3;
  else if (ratio >= 0.36) stars = 2;
  else if (ratio >= 0.16) stars = 1;

  if (!cleared) {
    return { stars: Math.min(3, stars), medal: 'none' };
  }
  if (ratio >= 0.98) return { stars: 5, medal: 'diamond' };
  if (ratio >= 0.94) return { stars: 5, medal: 'platinum' };
  if (ratio >= 0.85) return { stars: 5, medal: 'gold' };
  return { stars: Math.max(4, stars), medal: 'none' };
}

export const SPLASH_HERO_IMAGE = splashHeroImg;
export const GENRE_COVERS = {
  POP: popCoverImg,
  ROCK: rockCoverImg,
  ELECTRONIC: electronicCoverImg,
  'HIP HOP': hiphopCoverImg,
  ALTERNATIVE: altCoverImg,
  BRASIL: brasilCoverImg,
};
