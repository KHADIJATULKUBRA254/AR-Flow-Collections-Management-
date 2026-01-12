
import React, { useState, useRef } from 'react';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { Card, Button, Modal } from '../components/UIComponents';
import { Upload, FileText, Check, ShieldAlert, X } from 'lucide-react';
import { Customer, Invoice, RiskLevel, InvoiceStatus } from '../types';

const ImportData: React.FC = () => {
  const { addCustomers, addInvoices, customers: existingCustomers, invoices: existingInvoices } = useData();
  const { isAdmin, user } = useAuth();
  const [activeTab, setActiveTab] = useState<'customers' | 'invoices'>('customers');
  const [csvContent, setCsvContent] = useState<string>('');
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modal State
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
    onConfirm?: () => void;
    showCancel: boolean;
    confirmText?: string;
  }>({
    isOpen: false,
    type: 'info',
    title: '',
    message: '',
    showCancel: false
  });

  const closeModal = () => {
    setModalConfig(prev => ({ ...prev, isOpen: false }));
  };

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-12 text-center text-slate-500">
        <ShieldAlert className="w-12 h-12 mb-4 text-amber-500" />
        <h2 className="text-xl font-semibold text-slate-700">Access Restricted</h2>
        <p className="mt-2">Only Administrators can import data.</p>
      </div>
    );
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setCsvContent(text);
      parseCSV(text);
    };
    reader.readAsText(file);
  };

  const parseCSV = (text: string) => {
    try {
      const lines = text.split('\n').filter(l => l.trim());
      if (lines.length === 0) {
        setError("File is empty.");
        setParsedData([]);
        return;
      }

      // Fix BOM (Byte Order Mark) issue which corrupts the first header
      let headerLine = lines[0];
      if (headerLine.charCodeAt(0) === 0xFEFF) {
        headerLine = headerLine.substring(1);
      }

      // Clean headers: remove quotes, trim whitespace
      const headers = headerLine.split(',').map(h => h.trim().replace(/^"|"$/g, ''));
      
      // VALIDATE HEADERS based on active tab
      const requiredCustomerHeaders = ['customer_id', 'customer_name'];
      const requiredInvoiceHeaders = ['invoice_id', 'customer_id', 'invoice_number'];

      const missingHeaders = activeTab === 'customers' 
        ? requiredCustomerHeaders.filter(h => !headers.includes(h))
        : requiredInvoiceHeaders.filter(h => !headers.includes(h));

      if (missingHeaders.length > 0) {
        setError(`Invalid CSV format. Missing required columns: ${missingHeaders.join(', ')}`);
        setParsedData([]);
        return;
      }

      const data = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        const row: any = {};
        headers.forEach((h, i) => {
          // Store values as string initially to match headers
          row[h] = values[i] || '';
        });
        return row;
      });
      
      setParsedData(data);
      setError('');
    } catch (err) {
      console.error("CSV Parse Error:", err);
      setError('Failed to parse CSV. Please check format.');
      setParsedData([]);
    }
  };

  const handleCancelImport = () => {
    setParsedData([]);
    setCsvContent('');
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = ''; 
    }
  };

  const executeImport = () => {
    try {
      const importMetadata = {
        importedBy: user?.email || 'unknown',
        importedAt: new Date().toISOString()
      };

      if (activeTab === 'customers') {
        const customers: Customer[] = parsedData.map((row, idx) => ({
          customer_id: row['customer_id'] || `C-IMP-${Date.now()}-${idx}`,
          customer_name: row['customer_name'] || 'Unknown',
          contact_email: row['contact_email'] || '',
          phone: row['phone'] || '',
          region: row['region'] || 'Other',
          credit_terms: parseInt(row['credit_terms'] || '30'),
          risk_level: Object.values(RiskLevel).includes(row['risk_level']) ? row['risk_level'] : RiskLevel.LOW,
          ...importMetadata
        }));
        addCustomers(customers);
      } else {
        const invoices: Invoice[] = parsedData.map((row, idx) => ({
          invoice_id: row['invoice_id'] || `INV-IMP-${Date.now()}-${idx}`,
          customer_id: row['customer_id'] || '',
          invoice_number: row['invoice_number'] || `UNK-${idx}`,
          invoice_date: row['invoice_date'] || new Date().toISOString().split('T')[0],
          due_date: row['due_date'] || new Date().toISOString().split('T')[0],
          invoice_amount: parseFloat(row['invoice_amount'] || '0'),
          currency: row['currency'] || 'USD',
          amount_paid: parseFloat(row['amount_paid'] || '0'),
          status: Object.values(InvoiceStatus).includes(row['status']) ? row['status'] : InvoiceStatus.OPEN,
          ...importMetadata
        }));
        addInvoices(invoices);
      }
      
      closeModal(); // Close confirmation modal
      
      // Show Success Modal
      setTimeout(() => {
        setModalConfig({
          isOpen: true,
          type: 'success',
          title: 'Import Successful',
          message: `Successfully imported ${parsedData.length} records.`,
          showCancel: false,
          onConfirm: () => {
            closeModal();
            handleCancelImport();
          }
        });
      }, 300);

    } catch (err: any) {
      console.error("Import Logic Error:", err);
      closeModal();
      setModalConfig({
        isOpen: true,
        type: 'error',
        title: 'Import Failed',
        message: `An error occurred: ${err.message}`,
        showCancel: false
      });
    }
  };

  const handleImportValidation = () => {
    console.log("Validating import...");
    if (parsedData.length === 0) return;

    // --- ROBUST DUPLICATE CHECK ---
    let duplicateFound = false;
    let duplicateDetails = '';

    if (activeTab === 'customers') {
      const existingIds = new Set(existingCustomers.map(c => String(c.customer_id).toLowerCase().trim()));
      const existingEmails = new Set(existingCustomers.map(c => c.contact_email.toLowerCase().trim()));

      for (const row of parsedData) {
        const newId = String(row['customer_id'] || '').toLowerCase().trim();
        const newEmail = String(row['contact_email'] || '').toLowerCase().trim();

        if (newId && existingIds.has(newId)) {
          duplicateFound = true;
          duplicateDetails = `Customer ID: ${row['customer_id']}`;
          break;
        }
        if (newEmail && existingEmails.has(newEmail)) {
          duplicateFound = true;
          duplicateDetails = `Email: ${row['contact_email']}`;
          break;
        }
      }
    } else if (activeTab === 'invoices') {
      const existingIds = new Set(existingInvoices.map(i => String(i.invoice_id).toLowerCase().trim()));
      const existingNumbers = new Set(existingInvoices.map(i => String(i.invoice_number).toLowerCase().trim()));

      for (const row of parsedData) {
        const newId = String(row['invoice_id'] || '').toLowerCase().trim();
        const newNumber = String(row['invoice_number'] || '').toLowerCase().trim();

        if (newId && existingIds.has(newId)) {
          duplicateFound = true;
          duplicateDetails = `Invoice ID: ${row['invoice_id']}`;
          break;
        }
        if (newNumber && existingNumbers.has(newNumber)) {
          duplicateFound = true;
          duplicateDetails = `Invoice #: ${row['invoice_number']}`;
          break;
        }
      }
    }

    if (duplicateFound) {
      setModalConfig({
        isOpen: true,
        type: 'error',
        title: 'Duplicate Detected',
        message: `The system found records that already exist in the database.\n\nConflict: ${duplicateDetails}\n\nPlease remove duplicate entries and try again.`,
        showCancel: false,
        confirmText: 'OK',
        onConfirm: closeModal
      });
      return; 
    }
    // --- END DUPLICATE CHECK ---

    // Show Confirmation Modal
    setModalConfig({
      isOpen: true,
      type: 'warning',
      title: 'Confirm Import',
      message: `Are you sure you want to import ${parsedData.length} ${activeTab}? \n\nThis will add records to the database as ${user?.email}.`,
      showCancel: true,
      confirmText: 'Yes, Import',
      onConfirm: executeImport
    });
  };

  return (
    <>
      <Modal 
        isOpen={modalConfig.isOpen} 
        onClose={closeModal} 
        type={modalConfig.type} 
        title={modalConfig.title}
        showCancel={modalConfig.showCancel}
        onConfirm={modalConfig.onConfirm}
        confirmText={modalConfig.confirmText}
      >
        {modalConfig.message}
      </Modal>

      <Card title="Import Data (Admin)">
        <div className="flex gap-4 border-b border-slate-100 mb-6">
          <button 
            className={`pb-2 px-4 font-medium text-sm ${activeTab === 'customers' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-500'}`}
            onClick={() => { setActiveTab('customers'); handleCancelImport(); }}
          >
            Import Customers
          </button>
          <button 
            className={`pb-2 px-4 font-medium text-sm ${activeTab === 'invoices' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-slate-500'}`}
            onClick={() => { setActiveTab('invoices'); handleCancelImport(); }}
          >
            Import Invoices
          </button>
        </div>

        <div className="mb-6 bg-slate-50 p-4 rounded text-sm text-slate-600">
          <p className="font-semibold mb-2">Required CSV Headers:</p>
          {activeTab === 'customers' ? (
            <code className="bg-white px-2 py-1 rounded border">customer_id, customer_name, contact_email, phone, region, credit_terms, risk_level</code>
          ) : (
            <code className="bg-white px-2 py-1 rounded border">invoice_id, customer_id, invoice_number, invoice_date, due_date, invoice_amount, amount_paid, status</code>
          )}
        </div>

        <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:bg-slate-50 transition-colors cursor-pointer relative">
          <input 
            ref={fileInputRef}
            type="file" 
            accept=".csv"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            onChange={handleFileUpload}
          />
          <Upload className="mx-auto h-10 w-10 text-slate-400 mb-2" />
          <p className="text-sm text-slate-600">Click to upload or drag and drop CSV</p>
        </div>

        {error && (
          <div className="mt-4 bg-red-50 text-red-600 p-3 rounded-md text-sm border border-red-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" />
            {error}
          </div>
        )}

        {parsedData.length > 0 && !error && (
          <div className="mt-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-medium flex items-center gap-2"><FileText className="w-4 h-4"/> Preview ({parsedData.length} records)</h3>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={handleCancelImport}
                  className="text-red-600 hover:bg-red-50 border-red-200"
                >
                  <X className="w-4 h-4 mr-1"/> Cancel Import
                </Button>
                <Button onClick={handleImportValidation} type="button">
                  <Check className="w-4 h-4 mr-1"/> Confirm Import as {user?.email}
                </Button>
              </div>
            </div>
            <div className="bg-slate-900 text-slate-200 p-4 rounded-md text-xs font-mono overflow-auto max-h-60">
              <pre>{JSON.stringify(parsedData.slice(0, 3), null, 2)}</pre>
              {parsedData.length > 3 && <p className="mt-2 text-slate-500">...and {parsedData.length - 3} more</p>}
            </div>
          </div>
        )}
      </Card>
    </>
  );
};

export default ImportData;
