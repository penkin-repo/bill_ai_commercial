type Props = {
  invoiceNumber: string;
  invoiceDate: string;
  onInvoiceNumberChange: (next: string) => void;
  onInvoiceDateChange: (next: string) => void;
};

export function InvoiceHeader({
  invoiceNumber,
  invoiceDate,
  onInvoiceNumberChange,
  onInvoiceDateChange,
}: Props) {
  return (
    <div className="w-full">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="flex flex-col group">
          <label className="block text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest ml-1">НОМЕР КП</label>
          <input
            type="text"
            value={invoiceNumber}
            onChange={(e) => onInvoiceNumberChange(e.target.value)}
            className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-base font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white outline-none transition-all"
          />
        </div>

        <div className="flex flex-col group">
          <label className="block text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest ml-1">ДАТА ПРЕДЛОЖЕНИЯ</label>
          <div className="relative">
            <input
              type="date"
              value={invoiceDate}
              onChange={(e) => onInvoiceDateChange(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50/50 border border-slate-200 rounded-xl text-base font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:bg-white outline-none appearance-none transition-all"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
