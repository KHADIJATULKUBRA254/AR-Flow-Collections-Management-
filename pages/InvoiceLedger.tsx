
import React, { useState } from 'react';
import { useData } from '../contexts/DataContext';
import { Card, Input, Select, Badge, Button, Modal } from '../components/UIComponents';
import { InvoiceStatus } from '../types';
import { Search, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const InvoiceLedger: React.FC = () => {
  const { invoices, customers, updateInvoice, deleteInvoice } = useData();
  const { canEdit, isAdmin } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [agingFilter, setAgingFilter] = useState<string>('all');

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

  const closeModal = () => setModalConfig(prev => ({ ...prev, isOpen: false }));

  const getCustomerName = (id: string) => customers.find(c => c.customer_id === id)?.customer_name || 'Unknown';

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.invoice_number.includes(searchTerm) || getCustomerName(inv.customer_id).toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
    const matchesAging = agingFilter === 'all' || inv.aging_bucket === agingFilter;
    return matchesSearch && matchesStatus && matchesAging;
  });

  const handleStatusChange = (invoiceId: string, newStatus: InvoiceStatus) => {
    if (!canEdit) return;
    const inv = invoices.find(i => i.invoice_id === invoiceId);
    if (inv) {
      updateInvoice({ ...inv, status: newStatus });
    }
  };

  const confirmDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setModalConfig({
      isOpen: true,
      type: 'warning',
      title: 'Delete Invoice',
      message: 'Are you sure you want to permanently delete this invoice?\n\nThis action will remove it from the live database immediately and cannot be undone.',
      showCancel: true,
      confirmText: 'Yes, Delete',
      onConfirm: () => handleExecuteDelete(id)
    });
  };

  const handleExecuteDelete = async (id: string) => {
    // Optimistically close modal
    closeModal();
    try {
      await deleteInvoice(id);
      // Success - no need for popup, row will disappear via realtime listener
    } catch (error) {
      console.error("Delete failed:", error);
      setModalConfig({
        isOpen: true,
        type: 'error',
        title: 'Delete Failed',
        message: 'Could not delete the invoice from the database. Please check your connection.',
        showCancel: false,
        confirmText: 'OK'
      });
    }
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

      <Card title="Invoice Ledger">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="md:col-span-2 relative">
             <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
             <Input 
               placeholder="Search by Invoice # or Customer..." 
               className="pl-10"
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
             />
          </div>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All Statuses</option>
            {Object.values(InvoiceStatus).map(s => <option key={s} value={s}>{s}</option>)}
          </Select>
          <Select value={agingFilter} onChange={(e) => setAgingFilter(e.target.value)}>
            <option value="all">All Aging Buckets</option>
            <option value="Current">Current</option>
            <option value="0-30">0-30 Days</option>
            <option value="31-60">31-60 Days</option>
            <option value="61-90">61-90 Days</option>
            <option value="90+">90+ Days</option>
          </Select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs uppercase font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Outstanding</th>
                <th className="px-4 py-3 text-center">Aging</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-xs text-slate-400">Imported By</th>
                {canEdit && <th className="px-4 py-3 text-center">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
               {filteredInvoices.length === 0 ? (
                  <tr><td colSpan={10} className="px-4 py-8 text-center text-slate-400">No invoices found.</td></tr>
               ) : (
                 filteredInvoices.map(inv => (
                   <tr key={inv.invoice_id} className="hover:bg-slate-50 transition-colors">
                     <td className="px-4 py-3 font-medium">{inv.invoice_number}</td>
                     <td className="px-4 py-3">{getCustomerName(inv.customer_id)}</td>
                     <td className="px-4 py-3">{inv.invoice_date}</td>
                     <td className="px-4 py-3">{inv.due_date}</td>
                     <td className="px-4 py-3 text-right">${inv.invoice_amount.toLocaleString()}</td>
                     <td className="px-4 py-3 text-right font-medium text-slate-800">${(inv.invoice_amount - inv.amount_paid).toLocaleString()}</td>
                     <td className="px-4 py-3 text-center">
                        <span className={`text-xs px-2 py-1 rounded ${inv.aging_bucket === '90+' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'}`}>
                            {inv.aging_bucket}
                        </span>
                     </td>
                     <td className="px-4 py-3">
                       <Badge type="status" value={inv.status}>{inv.status}</Badge>
                     </td>
                     <td className="px-4 py-3 text-xs text-slate-500 truncate max-w-[150px]" title={inv.importedBy || ''}>
                       {inv.importedBy || '-'}
                     </td>
                     {canEdit && (
                        <td className="px-4 py-3">
                            <div className="flex items-center justify-center gap-2">
                              <select 
                                  className="text-xs border border-slate-300 rounded px-1 py-1 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                                  value={inv.status}
                                  onChange={(e) => handleStatusChange(inv.invoice_id, e.target.value as InvoiceStatus)}
                              >
                                  {Object.values(InvoiceStatus).map(s => <option key={s} value={s}>{s}</option>)}
                              </select>
                              {isAdmin && (
                                <button 
                                    className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded transition-colors"
                                    onClick={(e) => confirmDelete(e, inv.invoice_id)}
                                    title="Delete Invoice (Admin Only)"
                                >
                                    <Trash2 size={16} />
                                </button>
                              )}
                            </div>
                        </td>
                     )}
                   </tr>
                 ))
               )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
};

export default InvoiceLedger;
