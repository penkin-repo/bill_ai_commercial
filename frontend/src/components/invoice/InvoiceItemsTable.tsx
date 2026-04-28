import { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Plus, Trash2, Truck, Package } from 'lucide-react';
import { models } from '../../../wailsjs/go/models';
import { formatMoneyInt } from '../../utils/num2words';
import { parseLocaleNumber } from '../../utils/number';
import { InvoiceRow } from './useInvoiceForm';

type Props = {
  rows: InvoiceRow[];
  activeProductRow: string | null;
  productResults: models.Product[];
  onOpenProductDropdown: (rowId: string) => void;
  onToggleProductDropdown: (rowId: string) => void;
  onSelectProduct: (rowId: string, product: models.Product) => void;
  onUpdateName: (rowId: string, value: string) => void;
  onUpdateUnit: (rowId: string, value: string) => void;
  onUpdateQuantity: (rowId: string, value: number) => void;
  onUpdatePrice: (rowId: string, value: number) => void;
  onUpdateDeliveryCost?: (rowId: string, value: number) => void;
  onUpdatePalletCapacity?: (rowId: string, value: number) => void;
  onUpdatePalletQuantity: (rowId: string, pallets: number) => void;
  onRemoveRow: (rowId: string) => void;
  onAddRow: () => void;
  onRoundToPallet: (rowId: string, direction: 'up' | 'down') => void;
  onCloseDropdown: () => void;
};

const units = ['шт', 'м²', 'м³', 'м.п.', 'кг', 'т', 'л', 'комп.', 'усл.', 'час', 'пал.', 'рул.', 'уп.'];

// Portal dropdown that renders outside any overflow context
function ProductDropdownPortal({
  anchorEl,
  products,
  onSelect,
  onClose,
}: {
  anchorEl: HTMLElement | null;
  products: models.Product[];
  onSelect: (p: models.Product) => void;
  onClose: () => void;
}) {
  const [rect, setRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (!anchorEl) return;
    const update = () => setRect(anchorEl.getBoundingClientRect());
    update();
    window.addEventListener('scroll', update, true);
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update, true);
      window.removeEventListener('resize', update);
    };
  }, [anchorEl]);

  // Close on click outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      const target = e.target as Node;
      if (anchorEl && !anchorEl.contains(target)) {
        const dropdown = document.getElementById('product-dropdown-portal');
        if (dropdown && !dropdown.contains(target)) {
          onClose();
        }
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [anchorEl, onClose]);

  if (!rect || products.length === 0) return null;

  return createPortal(
    <div
      id="product-dropdown-portal"
      style={{
        position: 'fixed',
        top: rect.bottom + 4,
        left: rect.left,
        width: rect.width,
        zIndex: 9999,
      }}
      className="bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden max-h-[400px] overflow-y-auto"
    >
      {products.map((p) => (
        <button
          key={p.id}
          onMouseDown={(e) => {
            e.preventDefault(); // prevent blur before click
            onSelect(p);
          }}
          className="w-full px-4 py-4 text-left hover:bg-emerald-50 border-b border-slate-50 last:border-0 flex items-center justify-between transition-colors"
        >
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-slate-800 text-base leading-snug truncate">{p.name}</span>
            <span className="text-[11px] text-slate-400 font-bold uppercase tracking-wider">{p.category}</span>
          </div>
          <div className="text-right shrink-0 ml-4">
            <span className="text-emerald-700 font-mono font-black text-lg">{formatMoneyInt(p.price)} ₽</span>
            <div className="text-[10px] text-slate-400 font-bold uppercase">за {p.unit}</div>
          </div>
        </button>
      ))}
    </div>,
    document.body
  );
}

export function InvoiceItemsTable({
  rows,
  activeProductRow,
  productResults,
  onOpenProductDropdown,
  onToggleProductDropdown,
  onSelectProduct,
  onUpdateName,
  onUpdateUnit,
  onUpdateQuantity,
  onUpdatePrice,
  onUpdateDeliveryCost,
  onUpdatePalletCapacity,
  onUpdatePalletQuantity,
  onRemoveRow,
  onAddRow,
  onRoundToPallet,
  onCloseDropdown,
}: Props) {
  const parentRef = useRef<HTMLDivElement>(null);
  // Track input elements for portal anchor
  const inputRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map());
  // Track local edits of pallet capacity to allow temporary values like "0," or "."
  const [localPalletCaps, setLocalPalletCaps] = useState<Record<string, string>>({});
  // Track local edits of pallets to allow temporarily empty string
  const [localPallets, setLocalPallets] = useState<Record<string, string>>({});

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 136,
    overscan: 5,
  });

  const activeRow = rows.find(r => r._id === activeProductRow);
  const activeAnchorEl = activeProductRow ? inputRefs.current.get(activeProductRow) ?? null : null;

  return (
    <>
      {/* Portal dropdown — outside all overflow contexts */}
      {activeProductRow && activeAnchorEl && productResults.length > 0 && (
        <ProductDropdownPortal
          anchorEl={activeAnchorEl}
          products={productResults}
          onSelect={(p) => onSelectProduct(activeProductRow, p)}
          onClose={onCloseDropdown}
        />
      )}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-4">
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest">ПОЗИЦИИ КП</h3>
          <button
            onClick={onAddRow}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-md shadow-emerald-100 active:scale-95"
          >
            <Plus className="w-4 h-4" /> Добавить товар
          </button>
        </div>

        <div ref={parentRef} className="max-h-[600px] overflow-x-hidden overflow-y-auto">
          <div
            style={{ height: `${virtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }}
          >
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const row = rows[virtualRow.index];
              const hasCap = row.pallet_capacity > 0;
              const rawPallets = hasCap ? row.quantity / row.pallet_capacity : 0;
              const pallets = Number.isFinite(rawPallets) ? Math.round(rawPallets + 1e-9) : 0;
              
              return (
                <div
                  key={row._id}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: `${virtualRow.size}px`,
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                  className={`px-4 py-3 border-b border-slate-100 last:border-0 transition-colors group ${
                    virtualRow.index % 2 === 1 ? 'bg-slate-50/60' : 'bg-white'
                  } hover:bg-emerald-50/20`}
                >
                  <div className="flex flex-col gap-2">
                    {/* Row index */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-slate-300 w-4">{virtualRow.index + 1}</span>
                      
                      {/* Full-width name input */}
                      <div className="flex-1 relative">
                        <textarea
                          ref={(el) => {
                            if (el) inputRefs.current.set(row._id, el);
                            else inputRefs.current.delete(row._id);
                          }}
                          rows={1}
                          value={row.name}
                          onChange={(e) => onUpdateName(row._id, e.target.value)}
                          onFocus={() => onOpenProductDropdown(row._id)}
                          onBlur={() => {
                            // Delay close so portal click fires first
                            setTimeout(onCloseDropdown, 150);
                          }}
                          placeholder="Введите название или выберите из каталога..."
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-emerald-500 bg-white transition-all resize-none leading-tight"
                          onDragStart={e => e.preventDefault()}
                        />
                      </div>
                      <button
                        onClick={() => onRemoveRow(row._id)}
                        className="p-1.5 text-slate-200 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Second row: all fields */}
                    <div className="flex items-end gap-3 pl-6 flex-wrap">
                      {/* Unit */}
                      <div className="w-20 shrink-0">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-widest">ЕД.</label>
                        <select
                          value={row.unit}
                          onChange={(e) => onUpdateUnit(row._id, e.target.value)}
                          className="w-full px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none appearance-none transition-all"
                        >
                          {units.map((u) => <option key={u} value={u}>{u}</option>)}
                        </select>
                      </div>

                      {/* Quantity */}
                      <div className="w-24 shrink-0">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-widest">КОЛ-ВО</label>
                        <input
                          type="number" step="0.01" min="0"
                          readOnly
                          value={row.quantity || ''}
                          className="w-full px-2 py-2 bg-slate-100/50 border border-slate-100 rounded-xl text-xs text-right font-bold text-slate-500 cursor-not-allowed"
                        />
                      </div>

                      {/* Price */}
                      <div className="w-28 shrink-0">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-widest">ЦЕНА (₽)</label>
                        <input
                          type="text" inputMode="numeric"
                          value={row.price || ''}
                          onFocus={(e) => (e.target as HTMLInputElement).select()}
                          onChange={(e) => onUpdatePrice(row._id, parseLocaleNumber(e.target.value))}
                          onDragStart={e => e.preventDefault()}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 text-right focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all"
                        />
                      </div>

                      {/* Delivery cost per pallet */}
                      <div className="w-28 shrink-0">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-widest flex items-center gap-1">
                          <Truck className="w-3 h-3" /> ДОСТ./ПАЛЛ.
                        </label>
                        <input
                          type="text" inputMode="numeric"
                          value={row.delivery_cost_per_pallet ?? ''}
                          onFocus={(e) => (e.target as HTMLInputElement).select()}
                          onChange={(e) => onUpdateDeliveryCost?.(row._id, parseLocaleNumber(e.target.value))}
                          onDragStart={e => e.preventDefault()}
                          className="w-full px-3 py-2 bg-emerald-50/20 border border-emerald-100 rounded-xl text-xs font-bold text-emerald-900 text-right focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all"
                        />
                      </div>

                      {/* Pallet capacity */}
                      <div className="w-28 shrink-0">
                        <label className="block text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-widest flex items-center gap-1 opacity-60">
                          <Package className="w-3 h-3" /> НА ПАЛЛЕТЕ
                        </label>
                        <input
                          type="text" inputMode="text"
                          value={localPalletCaps[row._id] !== undefined ? localPalletCaps[row._id] : (row.pallet_capacity ? String(row.pallet_capacity) : '')}
                          onFocus={(e) => {
                            setLocalPalletCaps(prev => ({ ...prev, [row._id]: row.pallet_capacity ? String(row.pallet_capacity) : '' }));
                            (e.target as HTMLInputElement).select();
                          }}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^0-9.,]/g, '');
                            setLocalPalletCaps(prev => ({ ...prev, [row._id]: raw }));
                          }}
                          onBlur={(e) => {
                            const val = parseLocaleNumber(e.target.value);
                            onUpdatePalletCapacity?.(row._id, val);
                            setLocalPalletCaps(prev => {
                              const copy = { ...prev };
                              delete copy[row._id];
                              return copy;
                            });
                          }}
                          onDragStart={e => e.preventDefault()}
                          placeholder="0.00"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 text-right focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all"
                        />
                      </div>

                      {/* Pallet counter + amount */}
                      <div className="flex-1 flex items-center justify-between gap-3 min-w-[200px]">
                        {/* Pallet +/- buttons (big) */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onRoundToPallet(row._id, 'down')}
                            title="Убрать 1 паллет"
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-orange-100 text-orange-600 hover:bg-orange-200 font-bold text-lg border border-orange-200 transition-all active:scale-95 shrink-0"
                          >
                            −
                          </button>
                          
                          <div className="text-center min-w-[64px]">
                            {hasCap ? (
                              <div className="flex flex-col items-center">
                                <input
                                  type="text"
                                  inputMode="text"
                                  value={localPallets[row._id] !== undefined ? localPallets[row._id] : String(pallets)}
                                  onFocus={(e) => {
                                    setLocalPallets(prev => ({...prev, [row._id]: String(pallets)}));
                                    e.target.select();
                                  }}
                                  onChange={(e) => {
                                    const raw = e.target.value.replace(/[^0-9.,]/g, '');
                                    setLocalPallets(prev => ({...prev, [row._id]: raw}));
                                  }}
                                  onBlur={(e) => {
                                    const raw = e.target.value.replace(',', '.');
                                    let val = parseFloat(raw);
                                    if (isNaN(val) || val <= 0) val = 1;
                                    val = Math.round(val);
                                    onUpdatePalletQuantity(row._id, val);
                                    setLocalPallets(prev => {
                                      const copy = {...prev};
                                      delete copy[row._id];
                                      return copy;
                                    });
                                  }}
                                  className="w-12 text-center text-sm font-black text-slate-800 leading-none bg-transparent border-0 border-b border-dashed border-slate-300 focus:border-emerald-500 focus:ring-0 p-0 outline-none"
                                />
                                <div className="text-[9px] text-emerald-600 uppercase font-black tracking-widest mt-0.5">ПАЛЛЕТ</div>
                              </div>
                            ) : (
                              <div className="text-[9px] text-slate-300 italic leading-tight">нет<br/>данных</div>
                            )}
                          </div>

                          <button
                            onClick={() => onRoundToPallet(row._id, 'up')}
                            title="Добавить 1 паллет"
                            className="w-9 h-9 flex items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 font-bold text-lg border border-emerald-200 transition-all active:scale-95 shrink-0"
                          >
                            +
                          </button>
                        </div>

                        {/* Amount */}
                        <div className="flex-1 text-right pr-2">
                          <div className="text-[10px] font-bold text-emerald-600/50 uppercase tracking-widest mb-1">СУММА + ДОСТ.</div>
                          <div className="text-sm font-black text-slate-800 tracking-tight">
                            {formatMoneyInt(row.amount || 0)} ₽
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
