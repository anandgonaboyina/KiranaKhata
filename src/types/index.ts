export type Language = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'mr' | 'bn' | 'gu';

export type SubscriptionStatus = 'trial' | 'active' | 'expired';

export type CustomerStatus = 'active' | 'paid';

export type TransactionType = 'item' | 'payment';

export type UserRole = 'shop' | 'admin';

export interface PaymentHistoryEntry {
  paidAt: string;
  amount: number;
  daysAdded: number;
  notedBy: string;
}

export interface ShopProfile {
  id: string;
  email: string;
  phone: string | null;
  shopName: string;
  photoUrl: string | null;
  qrCodeUrl: string | null;
  preferredLanguage: Language;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: UserRole;
  subscriptionStatus: SubscriptionStatus;
  effectiveStatus: SubscriptionStatus;
  subscriptionExpiresAt: string;
  daysRemaining: number;
  isExpired: boolean;
  lastPaidAt: string | null;
  lastPaidAmount: number | null;
  paymentHistory: PaymentHistoryEntry[];
  createdAt?: string;
}

export interface PublicBillingInfo {
  adminPhone: string;
  upiId: string;
  upiName: string;
  monthlyFee: number;
  updatedAt?: string;
}

export interface SettlementHistoryEntry {
  amount: number;
  settledAt: string;
}

export interface CustomerSummary {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  photoUrl: string | null;
  totalPending: number;
  lastUpdatedAt: string;
  status: CustomerStatus;
  lastSettledAt?: string | null;
  settlementHistory?: SettlementHistoryEntry[];
  deleteAt?: string | null;
  lastReminderSentAt?: string | null;
  createdAt: string;
}

export interface TransactionRecord {
  id: string;
  shopId: string;
  customerId: string;
  clientTxId: string;
  type: TransactionType;
  itemName: string;
  quantity?: number;
  unitPrice?: number;
  amount: number;
  date: string;
  weekday?: string | null;
  isPaid?: boolean;
  paidAt?: string | null;
  settledByTxId?: string | null;
  settledItemId?: string | null;
  createdAt: string;
}

export interface QueuedOfflineItem {
  clientTxId: string;
  kind: 'new_customer_with_optional_item' | 'add_item';
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  itemName?: string;
  quantity?: number;
  unitPrice?: number;
  amount?: number;
  date: string;
  createdAt: string;
  tempCustomerId?: string;
  lastError?: string;
}

export interface AdminShopRow {
  id: string;
  shopName: string;
  email: string;
  phone: string | null;
  preferredLanguage: Language;
  emailVerified: boolean;
  phoneVerified: boolean;
  subscriptionStatus: SubscriptionStatus;
  effectiveStatus: SubscriptionStatus;
  subscriptionExpiresAt: string;
  daysRemaining: number;
  isExpired: boolean;
  lastPaidAt: string | null;
  lastPaidAmount: number | null;
  paymentHistoryCount: number;
  customerCount: number;
  pendingCustomerCount: number;
  totalPendingAmount: number;
  createdAt: string;
}

export interface AdminShopCustomerPeek {
  id: string;
  name: string;
  phone: string;
  totalPending: number;
  status: CustomerStatus;
  lastUpdatedAt: string;
}

export interface PublicCustomerShopBalance {
  shopId: string;
  shopName: string;
  shopPhone: string | null;
  shopPhotoUrl: string | null;
  shopQrCodeUrl: string | null;
  shopLanguage: Language;
  customerId: string;
  customerName: string;
  customerPhotoUrl: string | null;
  totalPending: number;
  status: CustomerStatus;
  lastUpdatedAt: string;
  lastSettledAt?: string | null;
  settlementHistory?: SettlementHistoryEntry[];
  deleteAt?: string | null;
  transactions: {
    id: string;
    type: TransactionType;
    itemName: string;
    quantity?: number;
    unitPrice?: number;
    amount: number;
    date: string;
    weekday?: string | null;
    isPaid: boolean;
  }[];
}
