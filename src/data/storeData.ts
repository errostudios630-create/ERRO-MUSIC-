import type { StoreRealPackage } from '../types/music';
import { ER_PREMIUM_TO_ER_RATE, PASS_PREMIUM_PRICE_BRL } from './constants';

export const REAL_MONEY_PACKAGES: StoreRealPackage[] = [
  {
    id: 'pass-premium',
    sku: 'com.errostudios.erotiles.pass_premium',
    title: 'Passe Premium (Temporada)',
    description: 'Libera 150 páginas com exatamente +400 ER Premium, caixas de gênero e temas exclusivos.',
    priceBrl: PASS_PREMIUM_PRICE_BRL,
    erPremiumAmount: 0,
    equivalentEr: 400 * ER_PREMIUM_TO_ER_RATE,
    highlight: 'Mais completo',
    isPass: true,
  },
  {
    id: 'pack-100',
    sku: 'com.errostudios.erotiles.erp_100',
    title: '100 ER Premium',
    description: 'Pacote inicial para desbloquear conteúdos e palcos especiais.',
    priceBrl: 'R$ 9,90',
    erPremiumAmount: 100,
    equivalentEr: 100 * ER_PREMIUM_TO_ER_RATE,
  },
  {
    id: 'pack-250',
    sku: 'com.errostudios.erotiles.erp_250',
    title: '250 ER Premium',
    description: 'Melhor equilíbrio para expandir sua coleção e temas de pista.',
    priceBrl: 'R$ 22,90',
    erPremiumAmount: 250,
    equivalentEr: 250 * ER_PREMIUM_TO_ER_RATE,
    highlight: 'Popular',
  },
  {
    id: 'pack-500',
    sku: 'com.errostudios.erotiles.erp_500',
    title: '500 ER Premium',
    description: 'Reserva completa para conteúdos e palcos Diamante.',
    priceBrl: 'R$ 39,90',
    erPremiumAmount: 500,
    equivalentEr: 500 * ER_PREMIUM_TO_ER_RATE,
  },
  {
    id: 'pack-1000',
    sku: 'com.errostudios.erotiles.erp_1000',
    title: '1.000 ER Premium',
    description: 'Pacote máximo oficial ERROSTUDIOS.',
    priceBrl: 'R$ 69,90',
    erPremiumAmount: 1000,
    equivalentEr: 1000 * ER_PREMIUM_TO_ER_RATE,
    highlight: 'Melhor valor',
  },
];
