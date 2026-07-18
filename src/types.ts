export interface StockHistoryItem {
  id: string;
  type: "INITIAL" | "RESTOCK" | "SALE" | "CANCEL";
  quantity: number; // e.g. +50 or -2
  notes: string;
  date: string;
  time?: string;
}

export interface Product {
  id: string;
  image: string;
  name: string;
  category: string;
  barcode: string;
  sellingPrice: number;
  purchasePrice: number;
  stockQuantity: number;
  description: string;
  supplierName: string;
  supplierPhone: string;
  lowStockLimit: number;
  stockHistory?: StockHistoryItem[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  visitCount: number;
  totalSpending: number;
  lastPurchaseDate: string;
  purchaseHistory: string[]; // references of Bill IDs
  notes?: string;
}

export interface BillItem {
  id: string; // unique item id inside bill
  productId?: string; // empty if custom item
  name: string;
  price: number;
  quantity: number;
  discountPercent: number; // per item discount
  barcode?: string;
}

export type PaymentMethod = "Cash" | "UPI" | "Card" | "Split";

export interface Bill {
  id: string;
  billNumber: string; // SLSF-XXXXXX
  date: string;
  time: string;
  customerName: string;
  customerPhone: string;
  items: BillItem[];
  subtotal: number;
  overallDiscountPercent: number;
  overallDiscountAmount: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  notes: string;
  createdBy: string;
  createdByRole?: "Owner" | "Staff";
  status: "PAID" | "CANCELLED";
  isSyncing?: boolean;
}

export interface UserSession {
  email?: string;
  phone: string;
  name: string;
  role: "Owner" | "Staff";
  loggedIn: boolean;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string; // stored hashed, never plain text
  isActive: boolean;
}

export interface OwnerConfig {
  email: string;
  phone: string;
  name: string;
  passwordHash: string; // stored hashed, never plain text
}

export interface StoreSettings {
  storeName: string;
  storeLogo: string;
  storeAddress: string;
  gstNumber?: string;
  whatsAppNumber: string;
  instagramLink: string;
  googleMapsLink: string;
  phoneNumber: string;
  printerConfig: {
    type: "Bluetooth" | "USB" | "A4";
    name: string;
    paperWidth: "58mm" | "80mm" | "A4";
  };
  backupFrequency: "Daily" | "Weekly" | "Manual";
  lastBackupDate: string;
}
