import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { models } from '../../wailsjs/go/models';
import {
  GetAllProducts,
  GetSetting,
  SetSetting,
  GetAllInvoiceTemplates,
} from '../services/wailsApp';

// --- Invoice draft state persisted across tab switches ---
export type VatMode = 'none' | 'included' | 'on_top';

export interface InvoiceRow {
  _id: string;
  product_id?: string;
  name: string;
  unit: string;
  quantity: number;
  price: number;
  amount: number;
  pallet_capacity: number;
  delivery_cost_per_pallet?: number;
}

export interface InvoiceDraft {
  invoiceNumber: string;
  invoiceNumberManual: boolean;
  invoiceDate: string;
  manufacturingDays: number;
  deliveryDays: string;
  deliveryCostPerPallet: number;
  discount: number;
  vatMode: VatMode;
  vatRate: number;
  selectedTemplateId: string;
  comment: string;
  rows: InvoiceRow[];
  activeConditions: string[];
  conditionOverrides: Record<string, string>;
  settingsLoaded: boolean;
}

function getTodayISO() {
  return new Date().toISOString().split('T')[0];
}

export const DEFAULT_DRAFT: InvoiceDraft = {
  invoiceNumber: '',
  invoiceNumberManual: false,
  invoiceDate: getTodayISO(),
  manufacturingDays: 25,
  deliveryDays: '10',
  deliveryCostPerPallet: 6000,
  discount: 0,
  vatMode: 'none',
  vatRate: 0.22,
  selectedTemplateId: '',
  comment: '',
  rows: [{ _id: '0', name: '', unit: 'шт', quantity: 1, price: 0, amount: 0, pallet_capacity: 0, delivery_cost_per_pallet: 6000 }],
  activeConditions: ['manufacturing', 'delivery', 'deliveryCost', 'discount'],
  conditionOverrides: {},
  settingsLoaded: false,
};

interface AppState {
  products: models.Product[];
  loading: boolean;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  refreshData: () => Promise<void>;
  dbReady: boolean;
  // Persisted invoice draft
  invoiceDraft: InvoiceDraft;
  setInvoiceDraft: React.Dispatch<React.SetStateAction<InvoiceDraft>>;
  // Templates (loaded once here, available everywhere)
  allTemplates: models.InvoiceTemplate[];
  // Helpers to persist conditions directly to DB
  saveActiveConditions: (conditions: string[]) => void;
}

const AppContext = createContext<AppState>({
  products: [],
  loading: true,
  activeTab: 'invoice',
  setActiveTab: () => {},
  refreshData: async () => {},
  dbReady: false,
  invoiceDraft: DEFAULT_DRAFT,
  setInvoiceDraft: () => {},
  allTemplates: [],
  saveActiveConditions: () => {},
});

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<models.Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('invoice');
  const [dbReady, setDbReady] = useState(false);
  const [invoiceDraft, setInvoiceDraft] = useState<InvoiceDraft>(DEFAULT_DRAFT);
  const [allTemplates, setAllTemplates] = useState<models.InvoiceTemplate[]>([]);

  const refreshData = useCallback(async () => {
    if (!dbReady) return;
    try {
      const prods = await GetAllProducts();
      setProducts(prods ?? []);
    } catch (e) {
      console.error('Error refreshing data:', e);
    }
  }, [dbReady]);

  // Load ALL settings + user conditions from DB once on app startup
  useEffect(() => {
    Promise.all([
      GetSetting('default_delivery_cost_per_pallet').catch(() => ''),
      GetSetting('default_manufacturing_days').catch(() => ''),
      GetSetting('default_delivery_days').catch(() => ''),
      GetSetting('default_vat_rate').catch(() => ''),
      GetSetting('default_warehouse').catch(() => ''),
      GetSetting('default_border_text').catch(() => ''),
      GetSetting('default_delivery_text').catch(() => ''),
      GetSetting('default_delivery_city_nom').catch(() => ''),
      GetSetting('user_active_conditions').catch(() => ''),
      GetSetting('user_condition_overrides').catch(() => ''),
      GetSetting('default_discount').catch(() => ''),
    ]).then(([dc, mfg, dd, vr, wh, bt, dt, cn, savedConds, savedOverrides, disc]) => {
      let restoredConditions: string[] | null = null;
      try { if (savedConds) restoredConditions = JSON.parse(savedConds); } catch {}
      let restoredOverrides: Record<string, string> | null = null;
      try { if (savedOverrides) restoredOverrides = JSON.parse(savedOverrides); } catch {}

      setInvoiceDraft(prev => ({
        ...prev,
        settingsLoaded: true,
        deliveryCostPerPallet: dc ? (Number(dc) || prev.deliveryCostPerPallet) : prev.deliveryCostPerPallet,
        manufacturingDays:     mfg ? (Number(mfg) || prev.manufacturingDays) : prev.manufacturingDays,
        deliveryDays:          dd  || prev.deliveryDays,
        vatRate:               vr  ? (Number(vr) / 100 || prev.vatRate) : prev.vatRate,
        discount:              disc !== '' && disc != null ? (Number(disc) || 0) : prev.discount,
        rows: prev.rows.map(r => ({ ...r, delivery_cost_per_pallet: dc ? (Number(dc) || r.delivery_cost_per_pallet) : r.delivery_cost_per_pallet })),
        activeConditions: (Array.isArray(restoredConditions) && restoredConditions.length > 0)
          ? restoredConditions
          : prev.activeConditions,
        conditionOverrides: {
          warehouse:    String(wh || ''),
          borderText:   String(bt || ''),
          deliveryText: String(dt || ''),
          cityNom:      String(cn || ''),
          ...(restoredOverrides ?? {}),
        },
      }));
    });

    // Load templates and products
    GetAllInvoiceTemplates().then(ts => {
      const active = (ts || []).filter(t => t?.is_active !== false);
      setAllTemplates(active);
      // Auto-select first template if none already selected
      if (active.length > 0) {
        setInvoiceDraft(prev => ({
          ...prev,
          selectedTemplateId: prev.selectedTemplateId || active[0].id,
        }));
      }
    }).catch(() => {});

    GetAllProducts().then(prods => setProducts(prods ?? [])).catch(() => {});

    setDbReady(true);
    setLoading(false);
  }, []);

  const saveActiveConditions = useCallback((conditions: string[]) => {
    SetSetting('user_active_conditions', JSON.stringify(conditions)).catch(() => {});
  }, []);

  const refreshData2 = useCallback(async () => {
    try {
      const prods = await GetAllProducts();
      setProducts(prods ?? []);
    } catch (e) {
      console.error('Error refreshing data:', e);
    }
  }, []);

  return (
    <AppContext.Provider value={{
      products, loading,
      activeTab, setActiveTab,
      refreshData: refreshData2,
      dbReady,
      invoiceDraft, setInvoiceDraft,
      allTemplates,
      saveActiveConditions,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
