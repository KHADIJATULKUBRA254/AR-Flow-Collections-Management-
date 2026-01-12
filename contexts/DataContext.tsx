
import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Customer, Invoice, EnrichedInvoice, InvoiceStatus, KPIMetrics } from '../types';
import * as StorageService from '../services/storageService';
import { useAuth } from './AuthContext';

interface DataContextType {
  customers: Customer[];
  invoices: EnrichedInvoice[];
  metrics: KPIMetrics;
  addCustomers: (newCustomers: Customer[]) => void;
  addInvoices: (newInvoices: Invoice[]) => void;
  updateInvoice: (updatedInvoice: Invoice) => void;
  deleteInvoice: (id: string) => Promise<void>;
  resetApp: () => void;
  isLoading: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<EnrichedInvoice[]>([]);
  const [metrics, setMetrics] = useState<KPIMetrics>({
    totalOutstanding: 0,
    totalOverdue: 0,
    totalPaid: 0,
    avgDSO: 0,
    paidPercentage: 0,
    agingBuckets: { 'Current': 0, '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 }
  });
  const [isLoading, setIsLoading] = useState(true);

  const calculateEnrichedData = useCallback((rawInvoices: Invoice[]): EnrichedInvoice[] => {
    const today = new Date();
    return rawInvoices.map(inv => {
      const dueDate = new Date(inv.due_date);
      const diffTime = today.getTime() - dueDate.getTime();
      const daysOverdue = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      let aging_bucket: EnrichedInvoice['aging_bucket'] = 'Current';
      if (inv.status !== InvoiceStatus.PAID) {
          if (daysOverdue <= 0) aging_bucket = 'Current';
          else if (daysOverdue <= 30) aging_bucket = '0-30';
          else if (daysOverdue <= 60) aging_bucket = '31-60';
          else if (daysOverdue <= 90) aging_bucket = '61-90';
          else aging_bucket = '90+';
      }

      // Auto update status if overdue and not paid/partial/disputed manual override
      let status = inv.status;
      if (daysOverdue > 0 && status === InvoiceStatus.OPEN) {
        status = InvoiceStatus.OVERDUE;
      }

      return { ...inv, days_overdue: daysOverdue, aging_bucket, status };
    });
  }, []);

  const calculateMetrics = useCallback((enrichedInvoices: EnrichedInvoice[]): KPIMetrics => {
    let totalOutstanding = 0;
    let totalOverdue = 0;
    let totalPaid = 0;
    let totalInvoiced = 0;
    const agingBuckets = { 'Current': 0, '0-30': 0, '31-60': 0, '61-90': 0, '90+': 0 };

    enrichedInvoices.forEach(inv => {
      const outstanding = inv.invoice_amount - inv.amount_paid;
      totalInvoiced += inv.invoice_amount;
      totalPaid += inv.amount_paid;
      
      if (inv.status !== InvoiceStatus.PAID && outstanding > 0) {
        totalOutstanding += outstanding;
        agingBuckets[inv.aging_bucket] += outstanding;
        
        if (inv.days_overdue > 0) {
          totalOverdue += outstanding;
        }
      }
    });

    const paidPercentage = totalInvoiced > 0 ? (totalPaid / totalInvoiced) * 100 : 0;
    const avgDSO = totalInvoiced > 0 ? (totalOutstanding / totalInvoiced) * 90 : 0; 

    return { totalOutstanding, totalOverdue, totalPaid, avgDSO, paidPercentage, agingBuckets };
  }, []);

  // Subscribe to Firebase Data
  useEffect(() => {
    if (!user) {
      setCustomers([]);
      setInvoices([]);
      return;
    }

    const unsubCustomers = StorageService.subscribeToCustomers((data) => {
      setCustomers(data);
    });

    const unsubInvoices = StorageService.subscribeToInvoices((data) => {
      const enriched = calculateEnrichedData(data);
      setInvoices(enriched);
      setMetrics(calculateMetrics(enriched));
      setIsLoading(false);
    });

    return () => {
      unsubCustomers();
      unsubInvoices();
    };
  }, [user, calculateEnrichedData, calculateMetrics]);

  const addCustomers = (newCustomers: Customer[]) => {
    StorageService.saveCustomers(newCustomers);
  };

  const addInvoices = (newInvoices: Invoice[]) => {
    StorageService.saveInvoices(newInvoices);
  };

  const updateInvoice = (updatedInvoice: Invoice) => {
    StorageService.updateSingleInvoice(updatedInvoice);
  };

  const deleteInvoice = async (id: string) => {
    try {
      await StorageService.deleteInvoice(id);
    } catch (error) {
      console.error("Error deleting invoice in Context:", error);
      throw error;
    }
  };

  const resetApp = () => {
    StorageService.resetData();
  };

  return (
    <DataContext.Provider value={{ 
      customers, 
      invoices, 
      metrics, 
      addCustomers, 
      addInvoices, 
      updateInvoice, 
      deleteInvoice,
      resetApp,
      isLoading
    }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData must be used within a DataProvider");
  return context;
};
