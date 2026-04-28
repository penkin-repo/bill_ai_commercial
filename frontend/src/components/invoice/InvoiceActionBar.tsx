import { CheckSquare, Zap } from 'lucide-react';

type Props = {
  successMsg: string;
  onDismissSuccess: () => void;
};

export function InvoiceActionBar({
  successMsg,
  onDismissSuccess,
}: Props) {
  return (
    <>
      {successMsg && (
        <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-5 py-3 rounded-lg shadow-lg animate-fade-in flex items-center gap-2" onClick={onDismissSuccess}>
          <CheckSquare className="w-5 h-5" />
          {successMsg}
        </div>
      )}

      <div className="sticky top-0 z-30 -mx-2 px-2 py-3 mb-6 bg-slate-50/95 backdrop-blur border-b border-slate-200">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-500" />
            Выставить КП
          </h2>
        </div>
      </div>
    </>
  );
}
