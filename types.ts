
export enum RiskLevel {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High'
}

export enum InvoiceStatus {
  PAID = 'Paid',
  OVERDUE = 'Overdue',
  PARTIAL = 'Partial',
  DISPUTED = 'Disputed',
  OPEN = 'Open'
}

export enum UserRole {
  ADMIN = 'ADMIN',
  AGENT = 'COLLECTIONS_AGENT',
  VIEWER = 'VIEWER'
}

export interface Customer {
  customer_id: string;
  customer_name: string;
  contact_email: string;
  phone: string;
  region: string;
  credit_terms: number;
  risk_level: RiskLevel;
  importedBy?: string;
  importedAt?: string;
}

export interface Invoice {
  invoice_id: string;
  customer_id: string;
  invoice_number: string;
  invoice_date: string; // ISO Date string
  due_date: string; // ISO Date string
  invoice_amount: number;
  currency: string;
  amount_paid: number;
  last_payment_date?: string;
  status: InvoiceStatus;
  importedBy?: string;
  importedAt?: string;
}

export interface EnrichedInvoice extends Invoice {
  days_overdue: number;
  aging_bucket: 'Current' | '0-30' | '31-60' | '61-90' | '90+';
}

export interface GeneratedEmail {
  subject: string;
  body: string;
  tone: string;
  generatedAt: string;
}

export interface KPIMetrics {
  totalOutstanding: number;
  totalOverdue: number;
  totalPaid: number;
  avgDSO: number;
  paidPercentage: number;
  agingBuckets: {
    'Current': number;
    '0-30': number;
    '31-60': number;
    '61-90': number;
    '90+': number;
  };
}
