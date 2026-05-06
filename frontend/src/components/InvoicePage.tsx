import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { numberToWords, formatMoney } from '../utils/num2words';
import {
  GenerateInvoice,
  GenerateInvoicePDF,
  GenerateInvoiceBoth,
  GetAllMyCompanies,
  GetAllInvoiceTemplates,
  GetNextInvoiceNumber,
  GetSetting,
  SetSetting,
  SearchProducts,
  UpsertInvoice,
} from '../services/wailsApp';

import { InvoiceActionBar } from './invoice/InvoiceActionBar';
import { InvoiceHeader } from './invoice/InvoiceHeader';
import { InvoiceItemsTable } from './invoice/InvoiceItemsTable';
import { InvoiceTotalsSummary } from './invoice/InvoiceTotalsSummary';
import { useInvoiceForm } from './invoice/useInvoiceForm';
import { models } from '../../wailsjs/go/models';
import { FileText, CheckSquare, Eraser, ChevronDown, Settings as SettingsIcon, Truck } from 'lucide-react';

export function InvoicePage() {
  const {
    products,
    refreshData,
    setActiveTab,
    invoiceDraft,
    setInvoiceDraft,
    saveActiveConditions,
    allTemplates,
  } = useApp();
  const { pushToast } = useToast();

  // Destructure draft fields for convenience
  const {
    invoiceNumber, invoiceDate, invoiceNumberManual,
    manufacturingDays, deliveryDays,
    deliveryCostPerPallet, discount,
    vatMode, vatRate, selectedTemplateId, comment,
    rows: draftRows,
    activeConditions = ['manufacturing', 'delivery', 'deliveryCost', 'discount'],
    conditionOverrides = {},
  } = invoiceDraft;

  const showManufacturing = activeConditions.includes('manufacturing');
  const showDeliveryDays  = activeConditions.includes('delivery');
  const showDelivery      = activeConditions.includes('deliveryCost');
  const showDiscount      = activeConditions.includes('discount');

  // Template flags for Сводка visibility — derived from template's show_delivery / show_discount settings
  // (set in SettingsPage per template). Computed here but used later after selectedTemplate is declared.
  const templateShowDelivery = allTemplates?.find(t => t.id === selectedTemplateId)?.show_delivery ?? false;
  const templateShowDiscount = allTemplates?.find(t => t.id === selectedTemplateId)?.show_discount ?? false;

  // All available condition options including text-based settings fields
  const ALL_CONDITION_OPTIONS: { id: string; label: string; type: 'number' | 'text'; unit?: string; settingKey?: string }[] = [
    { id: 'manufacturing', label: 'Срок изготовления', type: 'number', unit: 'дн.', settingKey: 'default_manufacturing_days' },
    { id: 'delivery',      label: 'Срок доставки',      type: 'text',   unit: 'дн.', settingKey: 'default_delivery_days' },
    { id: 'deliveryCost',  label: 'Цена за паллет',    type: 'number', unit: '₽',   settingKey: 'default_delivery_cost_per_pallet' },
    { id: 'discount',      label: 'Скидка',               type: 'number', unit: '%' },
    { id: 'warehouse',     label: 'Склад',                 type: 'text',   settingKey: 'default_warehouse' },
    { id: 'borderText',    label: 'Текст (если есть бордюр)', type: 'text', settingKey: 'default_border_text' },
    { id: 'deliveryText',  label: 'Текст стоимости доставки', type: 'text', settingKey: 'default_delivery_text' },
    { id: 'cityNom',       label: 'Город (именительный)', type: 'text', settingKey: 'default_delivery_city_nom' },
  ];
  const availableConditions = ALL_CONDITION_OPTIONS.filter(c => !activeConditions.includes(c.id));

  function addCondition(id: string) {
    if (!id || activeConditions.includes(id)) return;
    const next = [...activeConditions, id];
    updateDraft('activeConditions', next);
    saveActiveConditions(next); // persist to DB via AppContext
    try { localStorage.setItem('bill_ai_active_conditions', JSON.stringify(next)); } catch {} // belt-and-suspenders
  }

  function removeCondition(id: string) {
    const next = activeConditions.filter(c => c !== id);
    updateDraft('activeConditions', next);
    saveActiveConditions(next);
    try { localStorage.setItem('bill_ai_active_conditions', JSON.stringify(next)); } catch {}
  }

  async function resetConditions() {
    try {
      const [dc, mfg, dd, wh, bt, dt, cn, disc] = await Promise.all([
        GetSetting('default_delivery_cost_per_pallet').catch(() => ''),
        GetSetting('default_manufacturing_days').catch(() => ''),
        GetSetting('default_delivery_days').catch(() => ''),
        GetSetting('default_warehouse').catch(() => ''),
        GetSetting('default_border_text').catch(() => ''),
        GetSetting('default_delivery_text').catch(() => ''),
        GetSetting('default_delivery_city_nom').catch(() => ''),
        GetSetting('default_discount').catch(() => ''),
      ]);
      setInvoiceDraft(prev => ({
        ...prev,
        deliveryCostPerPallet: Number(dc) || 6000,
        manufacturingDays:     Number(mfg) || 25,
        deliveryDays:          dd || '10',
        discount:              disc !== '' ? Number(disc) : 0,
        conditionOverrides: {
          ...prev.conditionOverrides,
          warehouse:    String(wh || ''),
          borderText:   String(bt || ''),
          deliveryText: String(dt || ''),
          cityNom:      String(cn || ''),
        },
      }));
      pushToast('Значения восстановлены из настроек', 'success');
    } catch (e) {
      console.error(e);
      pushToast('Ошибка сброса', 'error');
    }
  }

  // Local raw strings for number inputs to avoid "06000" bug and allow clearing
  const [rawInputs, setRawInputs] = useState<Record<string, string>>({});

  function getRaw(key: string, numValue: number | string) {
    return rawInputs[key] !== undefined ? rawInputs[key] : String(numValue);
  }

  function commitRawNumber(key: keyof typeof invoiceDraft, raw: string, fallback: number) {
    const n = parseFloat(raw.replace(',', '.'));
    const val = isNaN(n) ? fallback : n;
    updateDraft(key, val as any);
    setRawInputs(prev => { const c = {...prev}; delete c[key]; return c; });
  }

  function updateDraft<K extends keyof typeof invoiceDraft>(key: K, value: typeof invoiceDraft[K]) {
    setInvoiceDraft(prev => ({ ...prev, [key]: value }));
  }

  // Templates come from AppContext (loaded once on startup)
  const [myCompanies, setMyCompanies] = useState<models.MyCompany[]>([]);

  const [savingInvoice, setSavingInvoice] = useState<false | 'docx' | 'pdf' | 'both'>(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [paramsExpanded, setParamsExpanded] = useState(false);

  // Settings and conditions are now loaded in AppContext on startup.
  // InvoicePage only needs to load companies (local state) on every mount.
  useEffect(() => {
    GetAllMyCompanies().then(comps => { if (comps?.length) setMyCompanies(comps); }).catch(() => {});
  }, []);

  // Save conditionOverrides to DB whenever they change
  useEffect(() => {
    if (!invoiceDraft.settingsLoaded) return;
    SetSetting('user_condition_overrides', JSON.stringify(conditionOverrides)).catch(() => {});
    try { localStorage.setItem('bill_ai_condition_overrides', JSON.stringify(conditionOverrides)); } catch {}
  }, [conditionOverrides, invoiceDraft.settingsLoaded]);

  // Automatically update invoice number to YYMMDD sequence based on the selected date if the user hasn't typed a manual number
  useEffect(() => {
    if (!invoiceDraft.invoiceNumberManual && invoiceDraft.invoiceDate) {
      const parts = invoiceDraft.invoiceDate.split('-');
      if (parts.length === 3) {
        const yy = parts[0].slice(2);
        const mm = parts[1];
        const dd = parts[2];
        setInvoiceDraft(prev => {
          if (prev.invoiceNumberManual) return prev;
          return { ...prev, invoiceNumber: `${yy}${mm}${dd}` };
        });
      }
    }
  }, [invoiceDraft.invoiceDate, invoiceDraft.invoiceNumberManual]);

  const selectedTemplate = allTemplates.find(t => t.id === selectedTemplateId) ?? null;

  // When template changes, apply its vatMode preset
  useEffect(() => {
    if (!selectedTemplate) return;
    setInvoiceDraft(prev => ({
      ...prev,
      vatMode: (selectedTemplate.vat_mode && selectedTemplate.vat_mode !== 'none' && selectedTemplate.vat_mode !== 'common')
        ? (selectedTemplate.vat_mode as any)
        : prev.vatMode,
    }));
  }, [selectedTemplateId, allTemplates]);

  const {
    rows,
    subtotal,
    vatAmount,
    total,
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
  } = useInvoiceForm(
    draftRows,
    (next) => updateDraft('rows', typeof next === 'function' ? next(draftRows) : next),
    vatMode,
    showDelivery ? deliveryCostPerPallet : 0,
    showDiscount ? discount : 0,
    vatRate
  );

  // Product search
  const [activeProductRow, setActiveProductRow] = useState<string | null>(null);
  const [productResults, setProductResults] = useState<models.Product[]>([]);

  function doProductSearch(term: string) {
    const cleaned = term.trim();
    if (cleaned.length === 0) {
      setProductResults(products || []);
      return;
    }
    SearchProducts(cleaned)
      .then((res: models.Product[]) => setProductResults(res || []))
      .catch(() => setProductResults([]));
  }

  function handleRowNameChange(id: string, value: string) {
    updateRow(id, 'name', value);
    doProductSearch(value);
    setActiveProductRow(id);
  }

  function openProductDropdown(rowId: string) {
    doProductSearch(getRowName(rowId));
    setActiveProductRow(rowId);
  }

  function handleSelectProduct(rowId: string, product: models.Product) {
    selectProduct(rowId, product);
    setActiveProductRow(null);
    setProductResults([]);
  }

  function closeDropdown() {
    setActiveProductRow(null);
  }

  function clearForm() {
    resetRows();
    setInvoiceDraft(prev => ({
      ...prev,
      invoiceNumber: '',
      invoiceNumberManual: false,
      comment: '',
      discount: 0,
    }));
    GetNextInvoiceNumber('').then(n => updateDraft('invoiceNumber', n || '1')).catch(() => {});
  }

  async function handleFinalize(mode: 'docx' | 'pdf' | 'both' = 'docx') {
    if (savingInvoice) return;
    if (!invoiceNumber.trim()) {
      pushToast('Укажите номер КП', 'error');
      return;
    }
    if (rows.every(r => !r.name.trim())) {
      pushToast('Добавьте хотя бы один товар', 'error');
      return;
    }
    if (!selectedTemplate?.file_path) {
      pushToast('Выберите шаблон в настройках и привяжите его здесь', 'error');
      return;
    }

    const items = rows
      .filter(r => r.name.trim())
      .map(r => ({
        product_id: r.product_id || '',
        name: r.name,
        unit: r.unit,
        quantity: r.quantity,
        price: r.price,
        sum: r.amount,
        pallet_capacity: r.pallet_capacity,
        delivery_cost_per_pallet: r.delivery_cost_per_pallet ?? 0,
      }));

    const currentCompany = myCompanies[0] || new models.MyCompany({ id: 'DEFAULT' });
    const finalVatRate = vatMode === 'none' ? 0 : vatRate;

    const inv = new models.Invoice({
      id: invoiceNumber.trim(),
      invoice_number: invoiceNumber.trim(),
      invoice_date: invoiceDate,
      my_company_id: currentCompany.id,
      vat_mode: vatMode,
      vat_rate: finalVatRate,
      items_json: JSON.stringify(items),
      subtotal,
      vat_amount: vatAmount,
      total,
      total_words: numberToWords(total),
      comment: comment || '',
      manufacturing_days: typeof manufacturingDays === 'string' ? Number(manufacturingDays) || 0 : manufacturingDays,
      delivery_city: deliveryDays,
      delivery_cost: showDelivery ? totalDeliveryCost : 0,
      // discount stored as %, must send to Go as rubles — applies ONLY to product (excl. delivery)
      discount: showDiscount ? Math.round((subtotal - totalDeliveryCost) * (Number(discount) || 0) / 100 * 100) / 100 : 0,
      header_type: '',
    });

    setSavingInvoice(mode);
    try {
      await UpsertInvoice(inv);
      await refreshData();
      if (mode === 'docx') {
        await GenerateInvoice(inv, currentCompany, selectedTemplate.file_path, false);
      } else if (mode === 'pdf') {
        await GenerateInvoicePDF(inv, currentCompany, selectedTemplate.file_path);
      } else {
        await GenerateInvoiceBoth(inv, currentCompany, selectedTemplate.file_path);
      }
      setSuccessMsg(`КП №${invoiceNumber} сохранено!`);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (e: any) {
      pushToast(e?.message ?? String(e), 'error');
    } finally {
      setSavingInvoice(false);
    }
  }

  const vatModeLabels: Record<'none' | 'included' | 'on_top', string> = {
    none: 'Без НДС',
    included: 'НДС включён',
    on_top: 'НДС сверху',
  };

  return (
    <div className="p-4 max-w-6xl mx-auto">
      <InvoiceActionBar
        successMsg={successMsg}
        onDismissSuccess={() => setSuccessMsg('')}
      />

      {/* Top row: Template selector + invoice number/date */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 mb-4 overflow-hidden">
        <div className="flex flex-col gap-6">
          {/* Row 1: Template selector */}
          <div className="w-full">
            <label className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest flex items-center gap-1.5 opacity-80">
              <FileText className="w-4 h-4 text-emerald-500" /> ШАБЛОН КОММЕРЧЕСКОГО ПРЕДЛОЖЕНИЯ
            </label>
            <div className="relative group/sel">
              <select
                value={selectedTemplateId}
                onChange={e => updateDraft('selectedTemplateId', e.target.value)}
                className="w-full px-4 py-3 border-2 border-emerald-100 bg-emerald-50/20 rounded-xl text-base font-bold text-emerald-900 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-none appearance-none cursor-pointer pr-10 hover:bg-emerald-50/50 transition-all shadow-sm"
              >
                <option value="">— Выберите нужный вариант КП —</option>
                {allTemplates.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-emerald-600 transition-transform group-hover/sel:scale-110" />
            </div>
            <div className="flex items-center gap-3 mt-2 px-1">
              {selectedTemplate && selectedTemplate.description && (
                <span className="text-[11px] text-slate-400 italic">Описание: {selectedTemplate.description}</span>
              )}
              <span className="inline-flex px-2.5 py-1 bg-emerald-100 text-emerald-700 rounded-full text-[10px] font-black uppercase tracking-widest ml-auto">
                {vatModeLabels[vatMode] ?? vatMode}
              </span>
            </div>
          </div>

          {/* Row 2: CP Number and Date (wrapped in a div for layout) */}
          <div className="w-full border-t border-slate-50 pt-1">
            <InvoiceHeader
              invoiceNumber={invoiceNumber}
              invoiceDate={invoiceDate}
              onInvoiceNumberChange={(next) => {
                updateDraft('invoiceNumber', next);
                updateDraft('invoiceNumberManual', true);
              }}
              onInvoiceDateChange={(d) => updateDraft('invoiceDate', d)}
            />
          </div>
        </div>
      </div>

      {/* Params Accordion */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-4 transition-all">
        <button
          onClick={() => setParamsExpanded(!paramsExpanded)}
          className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                <SettingsIcon className="w-4 h-4" />
            </div>
            <span className="text-sm font-black text-slate-800 uppercase tracking-widest">Дополнительные условия</span>
          </div>
          <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform duration-300 ${paramsExpanded ? 'rotate-180' : ''}`} />
        </button>

        {paramsExpanded && (
          <div className="px-5 pb-6 pt-2 border-t border-slate-50 animate-in fade-in slide-in-from-top-2 duration-300">
            {/* Condition Controls (Reset + Add) */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-5 border-b border-slate-100">
                <button
                  onClick={() => { void resetConditions(); }}
                  className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-emerald-700 transition-colors bg-slate-100/50 hover:bg-emerald-50 px-3 py-1.5 rounded-lg"
                >
                  Сбросить к стандартным
                </button>

                {availableConditions.length > 0 && (
                  <div className="relative group/add">
                    <select
                      value=""
                      onChange={e => addCondition(e.target.value)}
                      className="pl-4 pr-8 py-1.5 border border-dashed border-emerald-300 rounded-lg text-xs font-bold text-emerald-700 bg-emerald-50/50 appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer hover:bg-emerald-50 transition-colors"
                    >
                      <option value="" disabled>+ Добавить условие...</option>
                      {availableConditions.map(c => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-500 pointer-events-none" />
                  </div>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {activeConditions.map(condId => {
                const opt = ALL_CONDITION_OPTIONS.find(o => o.id === condId);
                if (!opt) return null;

                const removeBtn = (
                  <button
                    onClick={() => removeCondition(condId)}
                    title="Удалить"
                    className="absolute -right-2 -top-2 w-5 h-5 bg-red-100 text-red-600 rounded-full flex items-center justify-center opacity-0 group-hover/field:opacity-100 transition-all hover:bg-red-500 hover:text-white pb-0.5 text-sm font-black shadow-sm"
                  >×</button>
                );

                const labelText = opt.unit
                  ? `${opt.label} (${opt.unit})`
                  : opt.label;

                // --- numeric fields bound to top-level draft keys ---
                if (condId === 'manufacturing') return (
                  <div key={condId} className="relative group/field animate-in zoom-in-95 duration-200">
                    <label className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest block">{labelText}</label>
                    <input
                      type="text" inputMode="numeric"
                      value={getRaw('manufacturingDays', manufacturingDays)}
                      onFocus={e => { setRawInputs(p => ({...p, manufacturingDays: String(manufacturingDays)})); (e.target as HTMLInputElement).select(); }}
                      onChange={e => setRawInputs(p => ({...p, manufacturingDays: e.target.value}))}
                      onBlur={() => commitRawNumber('manufacturingDays', rawInputs['manufacturingDays'] ?? String(manufacturingDays), 25)}
                      onDragStart={e => e.preventDefault()}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all"
                    />
                    {removeBtn}
                  </div>
                );

                if (condId === 'delivery') return (
                  <div key={condId} className="relative group/field animate-in zoom-in-95 duration-200">
                    <label className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest block">{labelText}</label>
                    <input
                      type="text"
                      value={deliveryDays}
                      onChange={e => updateDraft('deliveryDays', e.target.value)}
                      onFocus={e => (e.target as HTMLInputElement).select()}
                      onDragStart={e => e.preventDefault()}
                      placeholder="10 или 10-12"
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all"
                    />
                    {removeBtn}
                  </div>
                );

                if (condId === 'deliveryCost') return (
                  <div key={condId} className="relative group/field animate-in zoom-in-95 duration-200">
                    <label className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest block flex items-center gap-1">
                      <Truck className="w-3 h-3" /> {labelText}
                    </label>
                    <input
                      type="text" inputMode="numeric"
                      value={getRaw('deliveryCostPerPallet', deliveryCostPerPallet)}
                      onFocus={e => { setRawInputs(p => ({...p, deliveryCostPerPallet: String(deliveryCostPerPallet)})); (e.target as HTMLInputElement).select(); }}
                      onChange={e => setRawInputs(p => ({...p, deliveryCostPerPallet: e.target.value}))}
                      onBlur={() => commitRawNumber('deliveryCostPerPallet', rawInputs['deliveryCostPerPallet'] ?? String(deliveryCostPerPallet), 6000)}
                      onDragStart={e => e.preventDefault()}
                      className="w-full px-3 py-2.5 bg-emerald-50/30 border border-emerald-100 rounded-xl text-sm font-bold text-emerald-900 text-right focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all"
                    />
                    {removeBtn}
                  </div>
                );

                if (condId === 'discount') return (
                  <div key={condId} className="relative group/field animate-in zoom-in-95 duration-200">
                    <label className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest block">{labelText}</label>
                    <input
                      type="text" inputMode="numeric"
                      value={getRaw('discount', discount)}
                      onFocus={e => { setRawInputs(p => ({...p, discount: String(discount)})); (e.target as HTMLInputElement).select(); }}
                      onChange={e => setRawInputs(p => ({...p, discount: e.target.value}))}
                      onBlur={() => commitRawNumber('discount', rawInputs['discount'] ?? String(discount), 0)}
                      onDragStart={e => e.preventDefault()}
                      className="w-full px-3 py-2.5 bg-emerald-50/30 border border-emerald-100 rounded-xl text-sm font-bold text-emerald-900 text-right focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all"
                    />
                    {removeBtn}
                  </div>
                );

                // --- text override fields (warehouse, borderText, deliveryText, cityNom) ---
                return (
                  <div key={condId} className="relative group/field animate-in zoom-in-95 duration-200 sm:col-span-2">
                    <label className="text-[10px] font-bold text-slate-400 mb-2 uppercase tracking-widest block">{opt.label}</label>
                    <input
                      type="text"
                      value={conditionOverrides[condId] ?? ''}
                      onChange={e => updateDraft('conditionOverrides', { ...conditionOverrides, [condId]: e.target.value })}
                      onFocus={e => (e.target as HTMLInputElement).select()}
                      onDragStart={e => e.preventDefault()}
                      placeholder={`Значение из настроек...`}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all"
                    />
                    {removeBtn}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Items Table */}
      <InvoiceItemsTable
        rows={rows}
        activeProductRow={activeProductRow}
        productResults={productResults}
        onOpenProductDropdown={openProductDropdown}
        onToggleProductDropdown={(rowId) => {
          if (activeProductRow === rowId) closeDropdown();
          else openProductDropdown(rowId);
        }}
        onSelectProduct={handleSelectProduct}
        onUpdateName={handleRowNameChange}
        onUpdateUnit={(id, value) => updateRow(id, 'unit', value)}
        onUpdateQuantity={(id, value) => updateRow(id, 'quantity', value)}
        onUpdatePrice={(id, value) => updateRow(id, 'price', value)}
        onUpdateDeliveryCost={showDelivery ? (id, value) => updateRow(id, 'delivery_cost_per_pallet', value) : undefined}
        onUpdatePalletCapacity={(id, value) => updateRow(id, 'pallet_capacity', value)}
        onUpdatePalletQuantity={updatePalletQuantity}
        onRemoveRow={removeRow}
        onAddRow={addRow}
        onRoundToPallet={roundToPallet}
        onCloseDropdown={closeDropdown}
      />

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 mb-4">
        <InvoiceTotalsSummary
          subtotal={subtotal}
          vatAmount={vatAmount}
          itemsTotal={itemsTotal}
          discountPct={templateShowDiscount ? (Number(discount) || 0) : 0}
          deliveryCostTotal={templateShowDelivery ? totalDeliveryCost : 0}
          total={templateShowDiscount ? total : subtotal}
          totalWords={templateShowDiscount ? totalWords : numberToWords(subtotal)}
          vatMode={vatMode}
          vatRate={vatRate}
        />
      </div>

      {/* Action buttons */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 px-4 py-3 mb-4">
        <div className="flex flex-wrap gap-2 justify-between items-center">
          <button
            onClick={clearForm}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <Eraser className="w-4 h-4" /> Очистить форму
          </button>
          <div className="flex gap-2">
            <button
              id="btn-save-docx"
              onClick={() => { void handleFinalize('docx'); }}
              disabled={!!savingInvoice}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 font-bold shadow-sm transition-all active:scale-95"
            >
              <CheckSquare className="w-4 h-4" /> {savingInvoice === 'docx' ? 'Создание...' : 'Сохранить DOCX'}
            </button>
            <button
              id="btn-save-pdf"
              onClick={() => { void handleFinalize('pdf'); }}
              disabled={!!savingInvoice}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-60 font-bold shadow-sm transition-all active:scale-95"
            >
              <CheckSquare className="w-4 h-4" /> {savingInvoice === 'pdf' ? 'Создание...' : 'Сохранить PDF'}
            </button>
            <button
              id="btn-save-both"
              onClick={() => { void handleFinalize('both'); }}
              disabled={!!savingInvoice}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 font-bold shadow-sm shadow-emerald-200 transition-all active:scale-95"
            >
              <CheckSquare className="w-4 h-4" /> {savingInvoice === 'both' ? 'Создание...' : 'DOCX + PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
