export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  cost: number;
  image: string;
  category: string;
  stock: number;
  createdAt: Date;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';

export interface Order {
  id: string;
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  status: OrderStatus;
  totalPrice: number;
  totalCost: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface FinancialReport {
  period: 'daily' | 'monthly' | 'yearly';
  revenue: number;
  cost: number;
  profit: number;
  ordersCount: number;
  cancelledCount: number;
  returnedCount: number;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'قيد الانتظار',
  processing: 'قيد المعالجة',
  shipped: 'تم الشحن',
  delivered: 'تم التوصيل',
  cancelled: 'ملغي',
  returned: 'مرتجع',
};

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  pending: 'bg-warning/20 text-warning',
  processing: 'bg-primary/20 text-primary',
  shipped: 'bg-accent/20 text-accent',
  delivered: 'bg-success/20 text-success',
  cancelled: 'bg-destructive/20 text-destructive',
  returned: 'bg-muted text-muted-foreground',
};

export const CATEGORIES = [
  'دمى',
  'ألعاب تعليمية',
  'ألعاب إلكترونية',
  'ألعاب خارجية',
  'ألعاب تركيب',
  'ألعاب أطفال رضع',
];
