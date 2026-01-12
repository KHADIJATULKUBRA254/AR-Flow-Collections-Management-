import { db } from "./firebase";
import { ref, onValue, set, remove, update } from "firebase/database";
import { Customer, Invoice } from "../types";

// --- Customers ---

export const subscribeToCustomers = (callback: (customers: Customer[]) => void) => {
  const customersRef = ref(db, 'customers');
  return onValue(customersRef, (snapshot) => {
    const data = snapshot.val();
    const customerList: Customer[] = data ? Object.values(data) : [];
    callback(customerList);
  });
};

export const saveCustomers = async (customers: Customer[]) => {
  const updates: Record<string, any> = {};
  customers.forEach(customer => {
    updates[`customers/${customer.customer_id}`] = customer;
  });
  await update(ref(db), updates);
};

// --- Invoices ---

export const subscribeToInvoices = (callback: (invoices: Invoice[]) => void) => {
  const invoicesRef = ref(db, 'invoices');
  return onValue(invoicesRef, (snapshot) => {
    const data = snapshot.val();
    const invoiceList: Invoice[] = data ? Object.values(data) : [];
    callback(invoiceList);
  });
};

export const saveInvoices = async (invoices: Invoice[]) => {
  const updates: Record<string, any> = {};
  invoices.forEach(invoice => {
    updates[`invoices/${invoice.invoice_id}`] = invoice;
  });
  await update(ref(db), updates);
};

export const updateSingleInvoice = async (invoice: Invoice) => {
  await set(ref(db, `invoices/${invoice.invoice_id}`), invoice);
};

export const deleteInvoice = async (invoiceId: string) => {
  await remove(ref(db, `invoices/${invoiceId}`));
};

// --- Utils ---

export const resetData = async () => {
  await remove(ref(db, 'customers'));
  await remove(ref(db, 'invoices'));
};
