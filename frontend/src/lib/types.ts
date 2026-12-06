export type Role = 'STAFF' | 'ADMIN';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  owner: boolean;
  active: boolean;
  lastActive: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  shortName: string;
  category: string;
  specs: string[];
  compat: {
    socket?: string;
    ramType?: string;
    formFactor?: string;
    maxFormFactor?: string;
    tdp?: number;
    watt?: number;
  };
  costPrice: number;
  unitPrice: number;
  stock: number;
  reorderLevel: number;
  warrantyMonths: number;
  serialTracked: boolean;
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
  submittedBy?: string | null;
  createdAt: string;
}

export interface CompatIssue {
  key: string;
  badProductId: number;
  category: string;
  message: string;
  need: Record<string, unknown>;
  suggestedSwapId?: number | null;
  suggestedSwapName?: string | null;
}

export interface CompatCheckResponse {
  compatible: boolean;
  checkedCount: number;
  issues: CompatIssue[];
}

export interface CustomerSummary {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  city?: string | null;
  since: string;
  billCount: number;
  lifetimeSpend: number;
  activeWarranties: number;
}

export interface BillItem {
  id: number;
  productId: number;
  sku: string;
  name: string;
  qty: number;
  unitPrice: number;
  warrantyMonths: number;
  serials: string[];
}

export interface Bill {
  id: number;
  billNumber: number;
  invoiceNumber: string;
  counterNo: number;
  billDate: string;
  time: string;
  cashierName: string;
  paymentMethod: string;
  subtotal: number;
  discountPct: number;
  discountAmount: number;
  discountReason?: string | null;
  discountApprovedBy?: string | null;
  vatAmount: number;
  totalAmount: number;
  customer?: CustomerSummary | null;
  items: BillItem[];
  lowStockTriggered?: string[];
}

export interface WarrantyItem {
  serialNumber: string;
  productId: number;
  productName: string;
  sku: string;
  billNumber: number;
  invoiceNumber: string;
  customerId?: number | null;
  customerName: string;
  customerPhone: string;
  purchaseDate: string;
  warrantyExpiry: string;
  active: boolean;
  daysRemaining: number;
}

export interface CustomerDetail {
  profile: CustomerSummary;
  warranties: WarrantyItem[];
  bills: Bill[];
}

export interface DiscountRequest {
  id: number;
  billRef: string;
  label: string;
  customerName: string;
  billSubtotal: number;
  discountPct: number;
  discountAmount: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CONSUMED';
  requestedBy: string;
  decidedBy?: string | null;
  createdAt: string;
}

export interface ReorderRecommendation {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  currentStock: number;
  recommendedQty: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  supplierName: string;
  note: string;
  status: 'SUBMITTED' | 'PO_CREATED' | 'ORDERED' | 'RECEIVED';
  requestedBy: string;
  createdAt: string;
}

export interface DamageReport {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  serialNumber: string;
  reason: string;
  supplierName: string;
  rmaNumber?: string | null;
  status: 'NOT_RAISED' | 'RMA_PENDING' | 'CREDIT_NOTE' | 'REPLACED' | 'REJECTED';
  loggedBy: string;
  createdAt: string;
}

export interface BusinessNote {
  id: number;
  authorName: string;
  authorRole: Role;
  noteType: 'SHIFT_NOTE' | 'CUSTOMER_REQUEST' | 'REMINDER' | 'ANNOUNCEMENT';
  body: string;
  pinned: boolean;
  createdAt: string;
}

export interface EmailAlertLog {
  id: number;
  recipientEmail: string;
  subject: string;
  alertType: string;
  productId?: number | null;
  productName: string;
  stockSnapshot?: number | null;
  reorderLevel?: number | null;
  deliveryStatus: string;
  sentAt: string;
}

export interface AdminDashboardData {
  todayRevenue: number;
  todayBills: number;
  weekRevenue: number;
  pendingItems: Product[];
  pendingDiscounts: DiscountRequest[];
  lowStockCount: number;
  openDamagesCount: number;
  dailySeries: Array<{
    day: string;
    date: string;
    revenue: number;
    bills: number;
    today: boolean;
  }>;
  topParts: Array<{
    sku: string;
    name: string;
    category: string;
    units: number;
    revenue: number;
  }>;
}
