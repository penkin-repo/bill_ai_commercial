import { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Save, CheckCircle, Settings as SettingsIcon, FileText, Upload, Trash2, HelpCircle, Edit2, Check, X } from 'lucide-react';
import { GetSetting, SetSetting, GetAllInvoiceTemplates, UpsertInvoiceTemplate, DeleteInvoiceTemplate, SelectTemplateFile } from '../services/wailsApp';
import { models } from '../../wailsjs/go/models';

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return String(error);
}

type SettingField = {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'number';
  defaultValue: string;
};

const SETTING_FIELDS: SettingField[] = [
  { key: 'default_delivery_cost_per_pallet', label: 'Стоимость доставки за паллет (₽)', placeholder: '6000', type: 'number', defaultValue: '6000' },
  { key: 'default_manufacturing_days', label: 'Срок изготовления (дней)', placeholder: '25', type: 'number', defaultValue: '25' },
  { key: 'default_delivery_days', label: 'Срок доставки (дней)', placeholder: '10', type: 'text', defaultValue: '10' },
  { key: 'default_delivery_city_nom', label: 'Город (Именительный падеж)', placeholder: 'Архангельск', type: 'text', defaultValue: 'Архангельск' },
  { key: 'default_warehouse', label: 'Склад', placeholder: 'на складе в Архангельске', type: 'text', defaultValue: 'на складе в Архангельске' },
  { key: 'default_border_text', label: 'Текст (если есть бордюр)', placeholder: ' и бордюрный камень', type: 'text', defaultValue: ' и бордюрный камень' },
  { key: 'default_delivery_text', label: 'Текст стоимости доставки', placeholder: 'Стоимость доставки в Архангельск', type: 'text', defaultValue: 'Стоимость доставки в Архангельск' },
  { key: 'default_vat_rate', label: 'Размер НДС (%)', placeholder: '22', type: 'number', defaultValue: '22' },
  { key: 'default_discount', label: 'Скидка по умолчанию (%)', placeholder: '0', type: 'number', defaultValue: '0' },
];

const VAT_OPTIONS = [
  { id: 'included', label: 'HДС включён' },
  { id: 'on_top',   label: 'НДС сверху' },
];

type EditingTemplate = {
  id: string;
  name: string;
  description: string;
  file_path: string;
  vat_mode: string;
  show_delivery: boolean;
  show_discount: boolean;
};

export function SettingsPage() {
  const { dbReady } = useApp();
  const { pushToast } = useToast();
  const [values, setValues] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const [templates, setTemplates] = useState<models.InvoiceTemplate[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditingTemplate | null>(null);

  useEffect(() => {
    if (!dbReady) return;
    loadSettings();
    loadTemplates();
  }, [dbReady]);

  async function loadSettings() {
    const pairs = await Promise.all(
      SETTING_FIELDS.map(f =>
        GetSetting(f.key).then((v: string) => [f.key, v || f.defaultValue] as [string, string]).catch(() => [f.key, f.defaultValue] as [string, string])
      )
    );
    const obj: Record<string, string> = {};
    for (const [k, v] of pairs) obj[k] = v;
    setValues(obj);
  }

  async function loadTemplates() {
    try {
      const ts = await GetAllInvoiceTemplates();
      setTemplates(ts || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function handleSave() {
    try {
      await Promise.all(SETTING_FIELDS.map(f => SetSetting(f.key, values[f.key] || f.defaultValue)));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      pushToast('Настройки сохранены', 'success');
    } catch (e: unknown) {
      pushToast(getErrorMessage(e), 'error');
    }
  }

  async function handleAddTemplate() {
    try {
      const path = await SelectTemplateFile();
      if (!path) return;
      const fileName = path.split(/[\\/]/).pop()?.replace(/\.docx$/i, '') || 'Шаблон';
      const t = new models.InvoiceTemplate({
        id: `tpl_${Date.now()}`,
        name: fileName,
        description: '',
        file_path: path,
        vat_mode: 'common',
        show_delivery: false,
        show_discount: false,
        is_active: true,
      });
      await UpsertInvoiceTemplate(t);
      pushToast('Шаблон добавлен', 'success');
      loadTemplates();
    } catch (e) {
      pushToast(getErrorMessage(e), 'error');
    }
  }

  function startEdit(t: models.InvoiceTemplate) {
    setEditingId(t.id);
    setEditForm({
      id: t.id,
      name: t.name,
      description: t.description || '',
      file_path: t.file_path,
      vat_mode: t.vat_mode || 'common',
      show_delivery: t.show_delivery || false,
      show_discount: t.show_discount || false,
    });
  }

  async function saveEdit() {
    if (!editForm) return;
    try {
      const t = new models.InvoiceTemplate({
        id: editForm.id,
        name: editForm.name,
        description: editForm.description,
        file_path: editForm.file_path,
        vat_mode: editForm.vat_mode,
        show_delivery: editForm.show_delivery,
        show_discount: editForm.show_discount,
        is_active: true,
      });
      await UpsertInvoiceTemplate(t);
      pushToast('Шаблон обновлён', 'success');
      setEditingId(null);
      setEditForm(null);
      loadTemplates();
    } catch (e) {
      pushToast(getErrorMessage(e), 'error');
    }
  }

  async function handleDeleteTemplate(id: string) {
    if (!confirm('Удалить шаблон?')) return;
    try {
      await DeleteInvoiceTemplate(id);
      loadTemplates();
    } catch (e) {
      pushToast(getErrorMessage(e), 'error');
    }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <h2 className="text-xl font-bold text-slate-800">Настройки программы</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General Settings */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-5">
            <div className="p-2 bg-emerald-50 rounded-lg">
              <SettingsIcon className="w-4 h-4 text-emerald-600" />
            </div>
            <h3 className="font-bold text-slate-800 text-sm">Значения по умолчанию</h3>
          </div>

          <div className="space-y-4 mb-6">
            {SETTING_FIELDS.map(f => (
              <div key={f.key}>
                <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-wider">{f.label}</label>
                <input
                  type={f.type}
                  value={values[f.key] ?? f.defaultValue}
                  onChange={e => setValues(prev => ({ ...prev, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
            <button onClick={() => void handleSave()}
              className="flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all active:scale-95">
              <Save className="w-3.5 h-3.5" /> Сохранить
            </button>
            {saved && (
              <span className="text-sm text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle className="w-4 h-4" /> Готово
              </span>
            )}
          </div>
        </div>

        {/* Placeholder reference */}
        <div className="bg-slate-900 rounded-2xl p-5 text-white relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <HelpCircle className="w-4 h-4 text-emerald-400" />
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-300">Метки шаблона (DOCX)</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['{{ОФЕРТА}}', 'Номер КП'],
                ['{{ДАТА}}', 'Дата КП'],
                ['{{СУММА}}', 'Итого товары'],
                ['{{СКИДКА}}', 'Скидка'],
                ['{{ИТОГО}}', 'К оплате'],
                ['{{ИТОГО_ПРОПИСЬЮ}}', 'Сумма прописью'],
                ['{{НАИМЕНОВАНИЕ}}', 'Название товара'],
                ['{{КОЛ}}', 'Количество'],
                ['{{ЦЕНА}}', 'Цена'],
                ['{{СУММА_ПОЗ}}', 'Сумма по строке'],
                ['{{ДНИ_ИЗГОТОВЛЕНИЯ}}', 'Срок изготовления'],
                ['{{ГОРОД_ДОСТАВКИ}}', 'Город'],
                ['{{СТОИМОСТЬ_ДОСТАВКИ}}', 'Стоимость доставки'],
                ['{{БОРДЮР}}', 'Текст бордюра'],
                ['{{СКЛАД}}', 'Текст склада'],
                ['{{ГОРОД_ИМ}}', 'Город (Им. падеж)'],
                ['{{ТЕКСТ_ДОСТАВКИ}}', 'Текст о доставке'],
              ].map(([tag, desc]) => (
                <div key={tag}>
                  <div className="font-mono text-emerald-400 text-[10px] font-bold">{tag}</div>
                  <div className="text-[9px] text-slate-500">{desc}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="absolute -right-6 -bottom-6 text-white/5">
            <FileText className="w-28 h-28" />
          </div>
        </div>
      </div>

      {/* Templates */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-amber-50 rounded-lg">
              <FileText className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Шаблоны DOCX</h3>
              <p className="text-[10px] text-slate-400 uppercase tracking-wider">Управление и настройка параметров шаблонов</p>
            </div>
          </div>
          <button onClick={handleAddTemplate}
            className="flex items-center gap-1.5 px-4 py-2 bg-amber-100 text-amber-800 rounded-xl text-xs font-bold hover:bg-amber-200 transition-all">
            <Upload className="w-3.5 h-3.5" /> Добавить шаблон
          </button>
        </div>

        {templates.length === 0 && (
          <div className="text-center py-10 text-slate-400 border border-dashed border-slate-200 rounded-xl">
            <FileText className="w-8 h-8 mx-auto mb-2 text-slate-200" />
            <p className="text-sm">Нет шаблонов. Нажмите «Добавить шаблон».</p>
          </div>
        )}

        <div className="space-y-3">
          {templates.map(t => (
            editingId === t.id && editForm ? (
              // Edit form
              <div key={t.id} className="border-2 border-emerald-200 rounded-2xl p-4 bg-emerald-50/30 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Название</label>
                    <input value={editForm.name}
                      onChange={e => setEditForm(p => p ? {...p, name: e.target.value} : null)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Описание</label>
                    <input value={editForm.description}
                      onChange={e => setEditForm(p => p ? {...p, description: e.target.value} : null)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none bg-white"
                      placeholder="Краткое описание..."
                    />
                  </div>
                </div>
                <div className="text-[10px] text-slate-400 font-mono truncate" title={editForm.file_path}>
                  📂 {editForm.file_path}
                </div>
                <div className="flex flex-wrap gap-4 items-center">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1 uppercase">Режим НДС</label>
                    <div className="flex gap-1.5 flex-wrap">
                      {VAT_OPTIONS.map(v => (
                        <button key={v.id} onClick={() => setEditForm(p => p ? {...p, vat_mode: v.id} : null)}
                          className={`px-3 py-1.5 text-xs rounded-lg border font-bold transition-all ${
                            editForm.vat_mode === v.id ? 'bg-blue-500 text-white border-blue-500' : 'border-slate-200 text-slate-600'
                          }`}>
                          {v.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-4 items-center mt-1">
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={editForm.show_delivery}
                        onChange={e => setEditForm(p => p ? {...p, show_delivery: e.target.checked} : null)}
                        className="w-4 h-4 rounded accent-emerald-600"
                      />
                      <span className="text-slate-700 font-medium text-xs">Показывать доставку</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm cursor-pointer">
                      <input type="checkbox" checked={editForm.show_discount}
                        onChange={e => setEditForm(p => p ? {...p, show_discount: e.target.checked} : null)}
                        className="w-4 h-4 rounded accent-emerald-600"
                      />
                      <span className="text-slate-700 font-medium text-xs">Показывать скидку</span>
                    </label>
                  </div>
                </div>
                <div className="flex gap-2 pt-1">
                  <button onClick={saveEdit}
                    className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700">
                    <Check className="w-3.5 h-3.5" /> Сохранить
                  </button>
                  <button onClick={() => { setEditingId(null); setEditForm(null); }}
                    className="flex items-center gap-1.5 px-3 py-2 border border-slate-200 text-slate-600 rounded-lg text-xs hover:bg-slate-50">
                    <X className="w-3.5 h-3.5" /> Отмена
                  </button>
                </div>
              </div>
            ) : (
              // Display row
              <div key={t.id} className="group flex items-center justify-between gap-4 p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:border-slate-200 hover:bg-white transition-all">
                <div className="flex items-center gap-3 overflow-hidden min-w-0">
                  <div className="p-2.5 bg-white rounded-xl shadow-sm border border-slate-100 shrink-0">
                    <FileText className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="overflow-hidden min-w-0">
                    <div className="text-sm font-bold text-slate-700 truncate">{t.name}</div>
                    {t.description && <div className="text-[10px] text-slate-400 italic">{t.description}</div>}
                    <div className="flex gap-2 mt-1 flex-wrap">
                      {t.vat_mode && t.vat_mode !== 'common' && (
                        <span className="inline-flex px-1.5 py-0.5 bg-blue-100 text-blue-700 rounded text-[9px] font-bold uppercase">
                          {VAT_OPTIONS.find(v => v.id === t.vat_mode)?.label ?? t.vat_mode}
                        </span>
                      )}
                      {t.show_delivery && (
                        <span className="inline-flex px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded text-[9px] font-bold uppercase">Доставка</span>
                      )}
                      {t.show_discount && (
                        <span className="inline-flex px-1.5 py-0.5 bg-red-100 text-red-700 rounded text-[9px] font-bold uppercase">Скидка</span>
                      )}
                    </div>
                    <div className="text-[9px] text-slate-300 font-mono truncate mt-0.5">{t.file_path}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => startEdit(t)}
                    className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDeleteTemplate(t.id)}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          ))}
        </div>

        <p className="text-[10px] text-slate-400 mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 leading-relaxed">
          <strong>Принцип работы:</strong> Каждый шаблон можно настроить — указать режим НДС, включить или скрыть поля доставки и скидки. 
          При выборе шаблона на странице КП эти настройки автоматически применяются к форме.
        </p>
      </div>
    </div>
  );
}
