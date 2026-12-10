export type Role = 'admin' | 'employee';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category_id: string | null;
  supplier_id: string | null;
  cost_price: number;
  selling_price: number;
  quantity: number;
  min_stock: number;
  unit: string;
  expiration_date: string | null;
  created_at: string;
  updated_at: string;
  category?: { name: string } | null;
  supplier?: { name: string } | null;
}

export interface Sale {
  id: string;
  user_id: string;
  total_amount: number;
  amount_paid: number;
  change_amount: number;
  created_at: string;
  profile?: { full_name: string } | null;
  sale_items?: SaleItem[];
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

export interface Purchase {
  id: string;
  supplier_id: string | null;
  user_id: string;
  total_cost: number;
  purchase_date: string;
  created_at: string;
  supplier?: { name: string } | null;
  profile?: { full_name: string } | null;
  purchase_items?: PurchaseItem[];
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  product_id: string;
  quantity: number;
  unit_cost: number;
  subtotal: number;
  product?: { name: string } | null;
}

export interface StockMovement {
  id: string;
  product_id: string;
  movement_type: 'in' | 'out' | 'sale' | 'purchase' | 'adjustment';
  quantity: number;
  reference_id: string | null;
  notes: string | null;
  user_id: string | null;
  created_at: string;
  product?: { name: string } | null;
}