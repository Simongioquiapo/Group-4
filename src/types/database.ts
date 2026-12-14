// Hand-written type matching our schema.
// If you prefer auto-generated types later, run:
//   npx supabase gen types typescript --project-id YOUR_REF > src/types/database.ts

export type UserRole = 'admin' | 'employee';
export type MovementType = 'in' | 'out' | 'adjustment';

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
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
  expiration_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductWithRelations extends Product {
  categories: { name: string } | null;
  suppliers: { name: string } | null;
}

export interface Sale {
  id: string;
  user_id: string;
  total_amount: number;
  amount_paid: number;
  change_due: number;
  created_at: string;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
}

export interface Purchase {
  id: string;
  user_id: string;
  supplier_id: string | null;
  total_cost: number;
  purchase_date: string;
  created_at: string;
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_cost: number;
  subtotal: number;
  created_at: string;
}

export interface StockMovement {
  id: string;
  product_id: string;
  user_id: string | null;
  type: MovementType;
  quantity: number;
  reason: string | null;
  reference_id: string | null;
  created_at: string;
}

export interface StockMovementWithProduct extends StockMovement {
  products: { name: string; sku: string } | null;
}