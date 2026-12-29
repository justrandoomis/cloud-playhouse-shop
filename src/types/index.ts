export interface ProductVariant {
  id: string;
  name: string;
  nameKu?: string;
  nameEn?: string;
  color?: string;
  size?: string;
  image?: string;
  price: number;
  cost: number;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  nameKu?: string;
  nameEn?: string;
  description: string;
  descriptionKu?: string;
  descriptionEn?: string;
  price: number;
  cost: number;
  image: string;
  images?: string[];
  category: string;
  stock: number;
  barcode?: string;
  createdAt: Date;
  variants?: ProductVariant[];
  dealType?: 'super_deals' | 'choice' | null;
  preorderEnabled?: boolean;
  videoUrl?: string;
  isHidden?: boolean;
  shelfCode?: string;
}

export type PreorderStatus = 'new' | 'awaiting_stock' | 'available' | 'shipped' | 'completed' | 'cancelled';

export interface Preorder {
  id: string;
  orderNumber: string;
  userId: string;
  productId: string;
  productSnapshot: Partial<Pick<Product, 'id' | 'name' | 'image' | 'category'>> & {
    variant?: Partial<ProductVariant> | null;
  };
  variantId?: string | null;
  quantity: number;
  unitPrice: number;
  deliveryPrice: number;
  totalPrice: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  province: string;
  notes?: string;
  adminNotes?: string;
  status: PreorderStatus;
  createdAt: Date;
  updatedAt: Date;
}

export const PREORDER_STATUS_LABELS: Record<PreorderStatus, string> = {
  new: 'جديد',
  awaiting_stock: 'بانتظار التوفر',
  available: 'متوفر - جاهز للشحن',
  shipped: 'تم الشحن',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

export const PREORDER_STATUS_COLORS: Record<PreorderStatus, string> = {
  new: 'bg-primary/20 text-primary',
  awaiting_stock: 'bg-warning/20 text-warning',
  available: 'bg-success/20 text-success',
  shipped: 'bg-accent/20 text-accent',
  completed: 'bg-success/20 text-success',
  cancelled: 'bg-destructive/20 text-destructive',
};

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: ProductVariant;
  bundleId?: string;
  bundleInstanceId?: string;
  bundleTitle?: string;
  bundlePrice?: number;
  bundleProductIds?: string[];
}

export interface Bundle {
  id: string;
  title: string;
  imageUrl: string;
  bundlePrice: number;
  productIds: string[];
  sortOrder: number;
  isActive: boolean;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'returned';

export interface DeliveryAddress {
  id: string;
  name: string;
  phone: string;
  province: string;
  nearestLandmark: string;
  fullAddress: string;
  isDefault: boolean;
}

export interface OrderExtraCost {
  id: string;
  label: string;
  amount: number;
}

export interface Order {
  id: string;
  items: CartItem[];
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  province: string;
  deliveryPrice: number;
  notes?: string;
  status: OrderStatus;
  totalPrice: number;
  totalCost: number;
  extraCosts?: OrderExtraCost[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'order' | 'promo' | 'system';
  read: boolean;
  createdAt: Date;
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

export const IRAQI_PROVINCES: Record<string, number> = {
  'بغداد': 5000,
  'البصرة': 7000,
  'نينوى': 8000,
  'أربيل': 8000,
  'النجف': 6000,
  'كربلاء': 6000,
  'السليمانية': 9000,
  'ذي قار': 7000,
  'الأنبار': 8000,
  'ديالى': 6000,
  'كركوك': 7000,
  'صلاح الدين': 7000,
  'بابل': 5500,
  'واسط': 6000,
  'ميسان': 7000,
  'المثنى': 7500,
  'القادسية': 6500,
  'دهوك': 9000,
};