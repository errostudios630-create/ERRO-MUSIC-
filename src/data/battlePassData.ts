import type { BattlePassReward } from '../types/music';
import {
  EXPECTED_FREE_PASS_ER_PREMIUM,
  EXPECTED_PREMIUM_PASS_ER_PREMIUM,
  FREE_PASS_TOTAL_PAGES,
  PREMIUM_PASS_TOTAL_PAGES,
} from './constants';

function buildFreeRewards(): BattlePassReward[] {
  const list: BattlePassReward[] = [];
  for (let page = 1; page <= FREE_PASS_TOTAL_PAGES; page++) {
    // Exatamente 10 × 20 = 200 ER Premium (páginas 5, 10, 15, ..., 50)
    if (page % 5 === 0) {
      list.push({
        page,
        track: 'free',
        itemName: '+20 ER Premium',
        category: 'ER Premium',
        quantity: 20,
        unitLabel: 'ER Premium',
        erPremiumAmount: 20,
      });
      continue;
    }

    if (page === 12) {
      list.push({
        page,
        track: 'free',
        itemName: 'Tema Pista "Rosa Neon Arena"',
        category: 'Tema de Pista',
        quantity: 1,
        unitLabel: 'tema',
        grantThemeId: 'theme-rose-neon',
      });
      continue;
    }

    if (page === 24) {
      list.push({
        page,
        track: 'free',
        itemName: 'Caixa de Gênero POP (+300 ER)',
        category: 'Caixa de Gênero',
        quantity: 300,
        unitLabel: 'ER',
        erAmount: 300,
      });
      continue;
    }

    if (page === 36) {
      list.push({
        page,
        track: 'free',
        itemName: 'Tema Pista "Laranja Pôr do Sol"',
        category: 'Tema de Pista',
        quantity: 1,
        unitLabel: 'tema',
        grantThemeId: 'theme-sunset-gold',
      });
      continue;
    }

    if (page % 2 === 1) {
      const amt = 200 + Math.floor(page / 10) * 50;
      list.push({
        page,
        track: 'free',
        itemName: `+${amt.toLocaleString('pt-BR')} ER`,
        category: 'Moeda ER',
        quantity: amt,
        unitLabel: 'ER',
        erAmount: amt,
      });
    } else {
      const xp = 120 + Math.floor(page / 10) * 30;
      list.push({
        page,
        track: 'free',
        itemName: `+${xp} XP de Conta`,
        category: 'XP de Conta',
        quantity: xp,
        unitLabel: 'XP',
        xpAmount: xp,
      });
    }
  }
  return list;
}

function buildPremiumRewards(): BattlePassReward[] {
  const list: BattlePassReward[] = [];
  for (let page = 1; page <= PREMIUM_PASS_TOTAL_PAGES; page++) {
    // Páginas 10, 20, ..., 140 => 14 × 25 = 350 ER Premium
    // Página 150 => +50 ER Premium
    // TOTAL EXATO = 400 ER Premium
    if (page === 150) {
      list.push({
        page,
        track: 'premium',
        itemName: '+50 ER Premium',
        category: 'ER Premium',
        quantity: 50,
        unitLabel: 'ER Premium',
        erPremiumAmount: 50,
      });
      continue;
    }

    if (page % 10 === 0) {
      list.push({
        page,
        track: 'premium',
        itemName: '+25 ER Premium',
        category: 'ER Premium',
        quantity: 25,
        unitLabel: 'ER Premium',
        erPremiumAmount: 25,
      });
      continue;
    }

    if (page === 15) {
      list.push({
        page,
        track: 'premium',
        itemName: 'Tema Pista "Safira Glacial"',
        category: 'Tema de Pista',
        quantity: 1,
        unitLabel: 'tema',
        grantThemeId: 'theme-sapphire-ice',
      });
      continue;
    }

    if (page === 45) {
      list.push({
        page,
        track: 'premium',
        itemName: 'Tema Pista "Violeta Extreme"',
        category: 'Tema de Pista',
        quantity: 1,
        unitLabel: 'tema',
        grantThemeId: 'theme-violet-extreme',
      });
      continue;
    }

    if (page === 95) {
      list.push({
        page,
        track: 'premium',
        itemName: 'Tema Pista "Esmeralda Diamante"',
        category: 'Tema de Pista',
        quantity: 1,
        unitLabel: 'tema',
        grantThemeId: 'theme-emerald-diamond',
      });
      continue;
    }

    if (page % 25 === 0) {
      list.push({
        page,
        track: 'premium',
        itemName: 'Caixa Especial de Gênero (+600 ER)',
        category: 'Caixa de Gênero',
        quantity: 600,
        unitLabel: 'ER',
        erAmount: 600,
      });
      continue;
    }

    if (page % 2 === 1) {
      const amt = 350 + Math.floor(page / 15) * 75;
      list.push({
        page,
        track: 'premium',
        itemName: `+${amt.toLocaleString('pt-BR')} ER`,
        category: 'Moeda ER',
        quantity: amt,
        unitLabel: 'ER',
        erAmount: amt,
      });
    } else {
      const xp = 240 + Math.floor(page / 20) * 50;
      list.push({
        page,
        track: 'premium',
        itemName: `+${xp} XP de Conta`,
        category: 'XP de Conta',
        quantity: xp,
        unitLabel: 'XP',
        xpAmount: xp,
      });
    }
  }
  return list;
}

export const FREE_PASS_REWARDS: BattlePassReward[] = buildFreeRewards();
export const PREMIUM_PASS_REWARDS: BattlePassReward[] = buildPremiumRewards();

export function assertBattlePassTotals() {
  const freePages = FREE_PASS_REWARDS.length;
  const freeErPremiumTotal = FREE_PASS_REWARDS.reduce((s, r) => s + (r.erPremiumAmount ?? 0), 0);
  const premiumPages = PREMIUM_PASS_REWARDS.length;
  const premiumErPremiumTotal = PREMIUM_PASS_REWARDS.reduce((s, r) => s + (r.erPremiumAmount ?? 0), 0);
  const valid =
    freePages === FREE_PASS_TOTAL_PAGES &&
    freeErPremiumTotal === EXPECTED_FREE_PASS_ER_PREMIUM &&
    premiumPages === PREMIUM_PASS_TOTAL_PAGES &&
    premiumErPremiumTotal === EXPECTED_PREMIUM_PASS_ER_PREMIUM;
  return { valid, freePages, freeErPremiumTotal, premiumPages, premiumErPremiumTotal };
}
