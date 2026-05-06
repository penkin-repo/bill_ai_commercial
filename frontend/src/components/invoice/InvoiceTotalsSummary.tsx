import { formatMoney } from '../../utils/num2words';

type Props = {
  subtotal: number;           // product+delivery total (from hook rows)
  vatAmount: number;
  itemsTotal: number;         // = subtotal after VAT adjustment
  deliveryCostTotal?: number; // separate delivery total
  discountPct: number;        // discount as PERCENTAGE (e.g. 7 for 7%)
  total: number;              // final total after discount (from hook finalTotal)
  totalWords: string;
  vatMode: 'none' | 'included' | 'on_top';
  vatRate: number;
};

export function InvoiceTotalsSummary({
  subtotal, vatAmount, deliveryCostTotal = 0, discountPct, total, totalWords, vatMode, vatRate, itemsTotal,
}: Props) {
  // Product-only amount (subtotal already includes delivery)
  const productOnly = subtotal - deliveryCostTotal;
  // discount in rubles = productOnly * discountPct / 100 (discount applies ONLY to product)
  const discountRubles = discountPct > 0 ? Math.round(productOnly * discountPct / 100 * 100) / 100 : 0;
  const productAfterDiscount = productOnly - discountRubles;
  const hasDelivery = deliveryCostTotal > 0;
  const hasDiscount = discountPct > 0;

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">

      {/* ─── Main KP Summary Card ─── */}
      <div className="flex-1 min-w-0 rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden shadow-sm">
        {/* Header */}
        <div className="px-5 py-3 bg-slate-100 border-b border-slate-200 flex items-center gap-2">
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em]">Сводка по КП</span>
          {vatMode !== 'none' && (
            <span className="ml-auto text-[9px] font-bold text-slate-400 uppercase tracking-wide">
              НДС {Math.round(vatRate * 100)}% {vatMode === 'included' ? 'включён' : 'сверху'}
            </span>
          )}
        </div>

        {/* Table rows */}
        <div className="px-5 py-4 space-y-0 divide-y divide-slate-100">

          {/* Product subtotal (without delivery) */}
          <div className="flex justify-between items-center py-2.5">
            <span className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider">
              Стоимость продукции
            </span>
            <span className="font-black text-slate-800 font-mono text-sm tabular-nums">
              {formatMoney(productOnly)} ₽
            </span>
          </div>

          {/* VAT breakdown */}
          {vatMode === 'included' && vatAmount > 0 && (
            <div className="flex justify-between items-center py-2 opacity-60">
              <span className="text-[10px] text-slate-500 italic uppercase tracking-wider">
                В т.ч. НДС {Math.round(vatRate * 100)}%:
              </span>
              <span className="font-mono text-[11px] text-slate-500 italic tabular-nums">
                {formatMoney(vatAmount)} ₽
              </span>
            </div>
          )}
          {vatMode === 'on_top' && vatAmount > 0 && (
            <div className="flex justify-between items-center py-2">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                НДС {Math.round(vatRate * 100)}% сверху:
              </span>
              <span className="font-mono text-[11px] text-emerald-700 font-bold tabular-nums">
                +{formatMoney(vatAmount)} ₽
              </span>
            </div>
          )}

          {/* Delivery */}
          {hasDelivery && (
            <div className="flex justify-between items-center py-2.5">
              <span className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider">
                Стоимость доставки
              </span>
              <span className="font-black text-slate-800 font-mono text-sm tabular-nums">
                {formatMoney(deliveryCostTotal)} ₽
              </span>
            </div>
          )}

          {/* Subtotal with delivery (before discount) — subtotal already includes delivery */}
          {hasDelivery && (
            <div className="flex justify-between items-center py-2.5 bg-slate-100/60 -mx-5 px-5">
              <span className="text-[11px] text-slate-600 font-semibold uppercase tracking-wider">
                Итого вкл. НДС
              </span>
              <span className="font-black text-slate-800 font-mono text-sm tabular-nums">
                {formatMoney(subtotal)} ₽
              </span>
            </div>
          )}

          {/* Discount */}
          {hasDiscount && (
            <div className="flex justify-between items-center py-2.5">
              <span className="text-[11px] text-red-600 font-black uppercase tracking-wider">
                Скидка {discountPct % 1 === 0 ? discountPct.toFixed(0) : discountPct.toFixed(1)}%
                <span className="text-[9px] ml-1 font-semibold opacity-70">(только на продукцию)</span>
              </span>
              <span className="font-black text-red-600 font-mono text-sm tabular-nums">
                −{formatMoney(discountRubles)} ₽
              </span>
            </div>
          )}
        </div>

        {/* Final total */}
        <div className="px-5 pb-5 pt-2 border-t-2 border-slate-300 bg-white">
          <div className="flex justify-between items-baseline mt-1">
            <div>
              <p className="text-[11px] font-black text-slate-800 uppercase tracking-widest">Итого:</p>
              {(hasDelivery || hasDiscount) && (
                <p className="text-[9px] text-slate-400 font-semibold mt-0.5">
                  {hasDiscount && 'продукция со скидкой'}
                  {hasDiscount && hasDelivery && ' + '}
                  {hasDelivery && 'доставка'}
                </p>
              )}
            </div>
            <span className="text-[26px] font-black text-slate-900 font-mono tracking-tighter tabular-nums leading-none">
              {formatMoney(total)} ₽
            </span>
          </div>

          {/* Mini breakdown if both discount and delivery */}
          {hasDiscount && hasDelivery && (
            <div className="mt-3 pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-x-4 gap-y-1 text-[10px]">
              <span className="text-slate-500">Продукция со скидкой:</span>
              <span className="text-right font-mono font-bold text-slate-700">{formatMoney(productAfterDiscount)} ₽</span>
              <span className="text-slate-500">Доставка:</span>
              <span className="text-right font-mono font-bold text-slate-700">{formatMoney(deliveryCostTotal)} ₽</span>
            </div>
          )}
        </div>
      </div>

      {/* ─── Sum in Words ─── */}
      {total > 0 && (
        <div className="lg:w-72 p-4 bg-amber-50/50 rounded-2xl border border-amber-100 flex flex-col justify-center shrink-0">
          <p className="text-[10px] text-amber-600 mb-2 font-black uppercase tracking-widest">
            Сумма прописью
          </p>
          <div className="p-3 bg-white/70 rounded-xl border border-amber-200/50">
            <p className="text-xs font-black text-slate-700 break-words leading-relaxed text-balance">
              {totalWords}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
