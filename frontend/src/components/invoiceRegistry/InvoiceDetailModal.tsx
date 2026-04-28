import { X } from 'lucide-react';
import { formatMoney } from '../../utils/num2words';
import { Modal } from '../ui/Modal';

type Props = {
  selectedInvoice: any;
  onClose: () => void;
  getCompanyName: (id: string) => string;
  getVatLabel: (mode: string) => string;
};

export function InvoiceDetailModal({ selectedInvoice, onClose, getCompanyName, getVatLabel }: Props) {
  return (
    <Modal
      open
      onClose={onClose}
      contentClassName="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col"
    >
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="text-lg font-semibold text-slate-800">Запись №{selectedInvoice.number || selectedInvoice.id}</h3>
        <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded text-slate-400">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-5 overflow-y-auto flex-1">
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div>
            <p className="text-xs text-slate-400 mb-1">Дата создания</p>
            <p className="font-medium text-sm text-slate-800">{selectedInvoice.dateLabel}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 mb-1">Компания</p>
            <p className="font-medium text-sm text-slate-800">{getCompanyName(selectedInvoice.company_id)}</p>
          </div>
          <div className="col-span-2">
            <p className="text-xs text-slate-400 mb-1">Доставка / Город</p>
            <p className="text-sm font-medium text-slate-800">{selectedInvoice.delivery_city || '-'} ({selectedInvoice.delivery_days || 0} дн, {formatMoney(selectedInvoice.delivery_cost)} ₽)</p>
          </div>
        </div>

        <div className="mb-6">
          <h4 className="text-sm font-semibold text-slate-700 border-b pb-2 mb-3">Состав</h4>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="pb-2 font-medium">Товар</th>
                <th className="pb-2 font-medium text-right w-20">Кол-во</th>
                <th className="pb-2 font-medium text-right w-24">Цена</th>
                <th className="pb-2 font-medium text-right w-24">Сумма</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {selectedInvoice.items?.map((item: any, idx: number) => (
                <tr key={idx}>
                  <td className="py-2 text-slate-800">{item.name}</td>
                  <td className="py-2 text-right text-slate-600">{item.quantity}</td>
                  <td className="py-2 text-right font-mono text-slate-600">{formatMoney(item.price)}</td>
                  <td className="py-2 text-right font-mono font-medium text-slate-800">{formatMoney(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-slate-50 rounded-lg p-4 grid grid-cols-2 gap-4 border border-slate-100">
          <div>
            <p className="text-xs text-slate-500 mb-1">Режим налога</p>
            <p className="text-sm font-medium text-slate-800">{getVatLabel(selectedInvoice.vat_mode)}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 mb-1">Подитог: <span className="font-mono text-slate-800 ml-2">{formatMoney(selectedInvoice.subtotal)} ₽</span></p>
            <p className="text-xs text-slate-500 mb-1">НДС: <span className="font-mono text-slate-800 ml-2">{formatMoney(selectedInvoice.vat_amount)} ₽</span></p>
            <p className="text-sm font-bold mt-2">Итого: <span className="font-mono text-slate-900 ml-2">{formatMoney(selectedInvoice.total)} ₽</span></p>
          </div>
        </div>

        {selectedInvoice.comment && (
          <div className="mt-4 p-3 bg-blue-50/50 rounded-lg border border-blue-100 text-sm">
            <strong className="text-blue-800 font-medium">Комментарий:</strong>
            <p className="text-blue-900 mt-1">{selectedInvoice.comment}</p>
          </div>
        )}
      </div>

      <div className="p-4 border-t bg-slate-50/80 mt-auto rounded-b-xl">
        <button onClick={onClose} className="w-full py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 text-slate-700">Закрыть</button>
      </div>
    </Modal>
  );
}
