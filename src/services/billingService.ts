import type { StoreRealPackage } from '../types/music';

/**
 * TRAVA RÍGIDA DE SEGURANÇA GOOGLE PLAY BILLING.
 * NUNCA liberar ER Premium ou Passe Premium sem recibo PURCHASED oficial da Google Play.
 */
export const STRICT_GOOGLE_PLAY_BILLING = true;

export const GOOGLE_PLAY_REQUIRED_MESSAGE =
  'Pagamento obrigatório via Carteira Google / Google Play. Conclua a compra pelo aplicativo oficial ERRO MUSIC na Google Play Store para liberar este pacote.';

export interface BillingPurchaseResult {
  success: boolean;
  blocked: boolean;
  sku: string;
  orderId?: string;
  purchaseToken?: string;
  message: string;
}

export interface BillingRestoreResult {
  success: boolean;
  blocked: boolean;
  restoredSkus: string[];
  message: string;
}

interface BillingWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      GooglePlayBilling?: {
        purchase: (opts: { sku: string }) => Promise<{
          orderId?: string;
          purchaseToken?: string;
          purchaseState?: 'PURCHASED' | 'PENDING' | 'UNSPECIFIED';
        }>;
        restore: () => Promise<{ skus?: string[] }>;
      };
    };
  };
  getDigitalGoodsService?: (provider: string) => Promise<{
    getDetails: (ids: string[]) => Promise<Array<{ itemId: string; price: { currency: string; value: string } }>>;
    listPurchases: () => Promise<Array<{ itemId: string; purchaseToken: string }>>;
  }>;
}

class BillingService {
  private isNativeGooglePlay(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as BillingWindow;
    return Boolean(w.Capacitor?.isNativePlatform?.() && w.Capacitor?.Plugins?.GooglePlayBilling);
  }

  public async purchasePackage(pkg: StoreRealPackage): Promise<BillingPurchaseResult> {
    if (this.isNativeGooglePlay()) {
      try {
        const w = window as BillingWindow;
        const res = await w.Capacitor!.Plugins!.GooglePlayBilling!.purchase({ sku: pkg.sku });
        if (res.purchaseState === 'PURCHASED' && res.purchaseToken && res.orderId) {
          return {
            success: true,
            blocked: false,
            sku: pkg.sku,
            orderId: res.orderId,
            purchaseToken: res.purchaseToken,
            message: `Compra verificada pela Google Play (${res.orderId}).`,
          };
        }
        return {
          success: false,
          blocked: true,
          sku: pkg.sku,
          message: 'Pagamento não confirmado como PURCHASED pela Google Play.',
        };
      } catch {
        return {
          success: false,
          blocked: true,
          sku: pkg.sku,
          message: GOOGLE_PLAY_REQUIRED_MESSAGE,
        };
      }
    }

    if (STRICT_GOOGLE_PLAY_BILLING) {
      return {
        success: false,
        blocked: true,
        sku: pkg.sku,
        message: GOOGLE_PLAY_REQUIRED_MESSAGE,
      };
    }

    return {
      success: false,
      blocked: true,
      sku: pkg.sku,
      message: GOOGLE_PLAY_REQUIRED_MESSAGE,
    };
  }

  public async restorePurchases(): Promise<BillingRestoreResult> {
    if (this.isNativeGooglePlay()) {
      try {
        const w = window as BillingWindow;
        const res = await w.Capacitor!.Plugins!.GooglePlayBilling!.restore();
        const skus = Array.isArray(res.skus) ? res.skus : [];
        return {
          success: true,
          blocked: false,
          restoredSkus: skus,
          message: skus.length
            ? `${skus.length} compra(s) restaurada(s) do Google Play.`
            : 'Nenhuma compra anterior encontrada nesta conta Google.',
        };
      } catch {
        return {
          success: false,
          blocked: true,
          restoredSkus: [],
          message: GOOGLE_PLAY_REQUIRED_MESSAGE,
        };
      }
    }
    return {
      success: false,
      blocked: true,
      restoredSkus: [],
      message: GOOGLE_PLAY_REQUIRED_MESSAGE,
    };
  }
}

export const billingService = new BillingService();
