import { useCallback, useMemo, useRef, useEffect } from 'react';
import { models } from '../../../wailsjs/go/models';
import { calcTotalsBySubtotal, netPriceFromGross, roundMoney } from '../../utils/invoiceMath';
import { numberToWords } from '../../utils/num2words';
import { InvoiceRow, VatMode } from '../../context/AppContext';

export { type VatMode, type InvoiceRow };

const DEFAULT_ROW: InvoiceRow = { _id: '0', name: '', unit: 'шт', quantity: 1, price: 0, amount: 0, pallet_capacity: 0, delivery_cost_per_pallet: 0 };

function calculateRowAmount(r: Partial<InvoiceRow>): number {
  const qty = typeof r.quantity === 'number' ? r.quantity : 0;
  const price = typeof r.price === 'number' ? r.price : 0;
  const deliveryCost = typeof r.delivery_cost_per_pallet === 'number' ? r.delivery_cost_per_pallet : 0;
  const cap = typeof r.pallet_capacity === 'number' ? r.pallet_capacity : 0;

  const productTotal = roundMoney(qty * price);
  let deliveryTotal = 0;
  if (cap > 0 && deliveryCost > 0) {
    const pallets = Math.ceil(qty / cap - 0.0001); // same epsilon
    deliveryTotal = roundMoney(pallets * deliveryCost);
  }
  return roundMoney(productTotal + deliveryTotal);
}

function normalizeRows(rawRows: any[], defaultDeliveryCost: number): InvoiceRow[] {
  return (rawRows || [])
    .filter((r: any) => r && typeof r._id === 'string')
    .map((r: any): InvoiceRow => {
      const quantity = typeof r.quantity === 'number' ? r.quantity : Number(r.quantity || 0);
      const price = typeof r.price === 'number' ? r.price : Number(r.price || 0);
      const delivery_cost_per_pallet = typeof r.delivery_cost_per_pallet === 'number' ? r.delivery_cost_per_pallet : defaultDeliveryCost;
      const pallet_capacity = typeof r.pallet_capacity === 'number' ? r.pallet_capacity : 0;

      const amount = calculateRowAmount({ quantity, price, delivery_cost_per_pallet, pallet_capacity });

      return {
        _id: r._id,
        product_id: r.product_id || '',
        name: r.name || '',
        unit: r.unit || 'шт',
        quantity: Number.isFinite(quantity) ? quantity : 1,
        price: Number.isFinite(price) ? price : 0,
        amount: Number.isFinite(amount) ? amount : 0,
        pallet_capacity: Number.isFinite(pallet_capacity) ? pallet_capacity : 0,
        delivery_cost_per_pallet: Number.isFinite(delivery_cost_per_pallet) ? delivery_cost_per_pallet : 0,
      };
    });
}

export function useInvoiceForm(
  rows: InvoiceRow[],
  setRows: (rows: InvoiceRow[] | ((prev: InvoiceRow[]) => InvoiceRow[])) => void,
  vatMode: VatMode,
  globalDeliveryCost: number = 0,
  discountPercent: number = 0,
  vatRate: number = 0.22
) {
  const nextRowIdRef = useRef(1);
  const prevVatModeRef = useRef<VatMode>(vatMode);

  useEffect(() => {
    const prev = prevVatModeRef.current;
    if (prev === vatMode) return;
    const wasOnTop = prev === 'on_top';
    const isOnTop = vatMode === 'on_top';
    if (wasOnTop === isOnTop) {
      prevVatModeRef.current = vatMode;
      return;
    }
    setRows((prevRows) => prevRows.map((r) => {
      if (r.price === 0) return r;
      const newPrice = isOnTop
        ? netPriceFromGross(r.price, vatRate)
        : roundMoney(r.price * (1 + vatRate));
      
      const newAmount = calculateRowAmount({ ...r, price: newPrice });
      return { ...r, price: newPrice, amount: newAmount };
    }));
    prevVatModeRef.current = vatMode;
  }, [vatMode, vatRate, setRows]);

  const syncNextRowId = useCallback((list: InvoiceRow[]) => {
    const maxId = list.reduce((acc, r) => {
      const n = Number.parseInt(r._id, 10);
      return Number.isNaN(n) ? acc : Math.max(acc, n);
    }, 0);
    nextRowIdRef.current = Math.max(maxId + 1, 1);
  }, []);

  const makeRowId = useCallback(() => {
    const id = String(nextRowIdRef.current);
    nextRowIdRef.current += 1;
    return id;
  }, []);

  const buildRow = useCallback((partial: Partial<InvoiceRow>): InvoiceRow => {
    const quantity = typeof partial.quantity === 'number' ? partial.quantity : 1;
    const price = typeof partial.price === 'number' ? partial.price : 0;
    const dp = typeof partial.delivery_cost_per_pallet === 'number' ? partial.delivery_cost_per_pallet : globalDeliveryCost;
    const pc = typeof partial.pallet_capacity === 'number' ? partial.pallet_capacity : 0;
    
    return {
      _id: makeRowId(),
      product_id: partial.product_id || '',
      name: partial.name || '',
      unit: partial.unit || 'шт',
      quantity,
      price,
      pallet_capacity: pc,
      delivery_cost_per_pallet: dp,
      amount: calculateRowAmount({ quantity, price, delivery_cost_per_pallet: dp, pallet_capacity: pc }),
    };
  }, [makeRowId, globalDeliveryCost]);

  const replaceRows = useCallback((nextRows: InvoiceRow[]) => {
    const safeRows = nextRows.length > 0 ? nextRows : [{ ...DEFAULT_ROW, delivery_cost_per_pallet: globalDeliveryCost }];
    setRows(safeRows);
    syncNextRowId(safeRows);
  }, [syncNextRowId, globalDeliveryCost, setRows]);

  const updateRow = useCallback((id: string, field: keyof InvoiceRow, value: string | number) => {
    setRows((prev) => prev.map((r) => {
      if (r._id !== id) return r;
      let updated = { ...r, [field]: value } as InvoiceRow;
      
      // Auto-round logic moved to manual pallet update or capacity change
      if (field === 'pallet_capacity') {
        const qty = updated.quantity;
        const cap = updated.pallet_capacity;
        if (qty > 0 && cap > 0) {
          const pallets = Math.ceil(qty / cap - 0.0001);
          updated.quantity = roundMoney(pallets * cap);
        }
      }

      updated.amount = calculateRowAmount(updated);
      return updated;
    }));
  }, [setRows]);

  const updatePalletQuantity = useCallback((id: string, pallets: number) => {
    setRows((prev) => prev.map((r) => {
      if (r._id !== id) return r;
      const cap = r.pallet_capacity;
      if (!cap || cap <= 0) return r;
      const newQty = roundMoney(pallets * cap);
      return { ...r, quantity: newQty, amount: calculateRowAmount({ ...r, quantity: newQty }) };
    }));
  }, [setRows]);

  const addRow = useCallback(() => {
    setRows((prev) => [...prev, buildRow({})]);
  }, [buildRow, setRows]);

  const removeRow = useCallback((id: string) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((r) => r._id !== id) : prev));
  }, [setRows]);

  const selectProduct = useCallback((rowId: string, product: models.Product) => {
    setRows((prev) => prev.map((r) => {
      if (r._id !== rowId) return r;
      const selectedPrice = vatMode === 'on_top'
        ? netPriceFromGross(product.price, vatRate)
        : product.price;
      const dc = globalDeliveryCost; // strictly use global cost on first select
      const pc = product.pallet_capacity || 0;
      
      // Auto unit detection
      let unit = product.unit || 'шт';
      const nameLower = product.name.toLowerCase();
      if (nameLower.includes('плитка')) unit = 'м²';
      else if (nameLower.includes('бордюр')) unit = 'шт';
      else if (nameLower.includes('камень')) unit = 'шт';

      let quantity = r.quantity || 1;
      if (pc > 0) {
        quantity = Math.ceil(quantity / pc - 0.0001) * pc;
      }

      return {
        ...r,
        product_id: product.id,
        name: product.name,
        unit: unit,
        quantity: quantity,
        price: selectedPrice,
        pallet_capacity: pc,
        delivery_cost_per_pallet: dc,
        amount: calculateRowAmount({ ...r, quantity, price: selectedPrice, pallet_capacity: pc, delivery_cost_per_pallet: dc }),
      };
    }));
  }, [vatMode, vatRate, globalDeliveryCost, setRows]);

  const roundToPallet = useCallback((rowId: string, direction: 'up' | 'down') => {
    setRows((prev) => prev.map((r) => {
      if (r._id !== rowId) return r;
      const cap = r.pallet_capacity;
      if (!cap || cap <= 0) return r;
      
      const currentPallets = r.quantity / cap;
      const newPallets = direction === 'up'
        ? Math.floor(currentPallets + 0.001) + 1
        : Math.max(1, Math.ceil(currentPallets - 0.001) - 1);
        
      const newQty = roundMoney(newPallets * cap);
      return { ...r, quantity: newQty, amount: calculateRowAmount({ ...r, quantity: newQty }) };
    }));
  }, [setRows]);

  const resetRows = useCallback(() => {
    nextRowIdRef.current = 1;
    setRows([{ ...DEFAULT_ROW, delivery_cost_per_pallet: globalDeliveryCost }]);
  }, [globalDeliveryCost, setRows]);

  const getRowName = useCallback((rowId: string) => {
    return rows.find((r) => r._id === rowId)?.name || '';
  }, [rows]);

  const subtotal = useMemo(() => rows.reduce((s, r) => s + (r.amount || 0), 0), [rows]);
  const { vatAmount, total: itemsTotal } = useMemo(() => calcTotalsBySubtotal(subtotal, vatMode, vatRate), [subtotal, vatMode, vatRate]);
  
  const totalPallets = useMemo(() => {
    return rows.reduce((acc, r) => {
      if (!r.name.trim() || !r.pallet_capacity || r.pallet_capacity <= 0) return acc;
      return acc + Math.ceil(r.quantity / r.pallet_capacity - 0.0001);
    }, 0);
  }, [rows]);

  const totalDeliveryCost = useMemo(() => {
    return rows.reduce((acc, r) => {
      if (!r.name.trim() || !r.pallet_capacity || r.pallet_capacity <= 0 || !r.delivery_cost_per_pallet) return acc;
      const pallets = Math.ceil(r.quantity / r.pallet_capacity - 0.0001);
      return acc + roundMoney(pallets * r.delivery_cost_per_pallet);
    }, 0);
  }, [rows]);

  const finalTotal = useMemo(() => {
    // Discount applies ONLY to product portion, NOT to delivery
    const productOnly = itemsTotal - totalDeliveryCost;
    const disc = productOnly * (discountPercent / 100);
    return Math.max(0, itemsTotal - disc);
  }, [itemsTotal, totalDeliveryCost, discountPercent]);

  const totalWords = useMemo(() => numberToWords(finalTotal), [finalTotal]);

  return {
    rows,
    subtotal,
    vatAmount,
    total: finalTotal,
    itemsTotal,
    totalPallets,
    totalDeliveryCost,
    totalWords,
    updateRow,
    updatePalletQuantity,
    addRow,
    removeRow,
    selectProduct,
    roundToPallet,
    resetRows,
    getRowName,
  };
}
