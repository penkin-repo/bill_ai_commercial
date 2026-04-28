export type VatMode = 'none' | 'included' | 'on_top';

export type CompanyInvoiceTemplate = {
  id: string;
  name: string;
  file_path: string;
  vat_mode: VatMode | string;
  is_default?: boolean;
  is_active?: boolean;
};

export type EditableItem = {
  product_id: string;
  name: string;
  unit: string;
  quantity: number;
  price: number;
  sum: number;
  pallet_capacity?: number;
};

export type InvoiceEditDraft = {
  id: string;
  number: string;
  date: string;
  company_id: string;
  comment: string;
  manufacturing_days: number;
  delivery_days: number;
  delivery_city: string;
  delivery_cost: number;
  header_type: string;
  vat_mode: VatMode;
  vat_rate: number;
  subtotal: number;
  vat_amount: number;
  total: number;
  total_words: string;
  items_json: string;
  items: EditableItem[];
  created_at: string;
  updated_at: string;
};
