import React, { useState, useRef } from 'react';
import { useData } from '../contexts/DataContext';
import { useAuth } from '../contexts/AuthContext';
import { Customer, InvoiceStatus, RiskLevel } from '../types';
import { Card, Button, Badge, Select } from '../components/UIComponents';
import { ArrowLeft, Mail, AlertTriangle, FileSpreadsheet, Image as ImageIcon } from 'lucide-react';
import { generateCollectionEmail } from '../services/geminiService';
import html2canvas from 'html2canvas';

interface CustomerDetailProps {
  customerId: string;
  onBack: () => void;
}

const CustomerDetail: React.FC<CustomerDetailProps> = ({ customerId, onBack }) => {
  const { customers, invoices } = useData();
  const { canEdit, isAdmin } = useAuth();
  
  const customer = customers.find(c => c.customer_id === customerId);
  const customerInvoices = invoices.filter(i => i.customer_id === customerId);
  const reportRef = useRef<HTMLDivElement>(null);
  
  const [emailTone, setEmailTone] = useState<'Polite' | 'Firm' | 'Urgent'>('Polite');
  const [generatedEmail, setGeneratedEmail] = useState<{ subject: string, body: string } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  if (!customer) return <div>Customer not found</div>;

  const totalOutstanding = customerInvoices.reduce((sum, i) => sum + (i.invoice_amount - i.amount_paid), 0);
  const overdueInvoices = customerInvoices.filter(i => i.status === InvoiceStatus.OVERDUE || (i.days_overdue > 0 && i.status !== InvoiceStatus.PAID));

  const handleGenerateEmail = async () => {
    setIsGenerating(true);
    setGeneratedEmail(null);
    try {
      const email = await generateCollectionEmail(customer, overdueInvoices, emailTone);
      setGeneratedEmail(email);
    } catch (e) {
      alert("Failed to generate email");
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (generatedEmail) {
      navigator.clipboard.writeText(`Subject: ${generatedEmail.subject}\n\n${generatedEmail.body}`);
      alert("Email copied to clipboard!");
    }
  };

  const handleDownloadStatement = () => {
    if (!customerInvoices.length) {
      alert("No invoices to download.");
      return;
    }
    
    // CSV Header
    let csv = 'Invoice #,Date,Due Date,Total Amount,Paid Amount,Outstanding Balance,Days Overdue,Status\n';
    
    // CSV Rows
    customerInvoices.forEach(inv => {
      const outstanding = (inv.invoice_amount - inv.amount_paid).toFixed(2);
      const row = [
        `"${inv.invoice_number}"`,
        `"${inv.invoice_date}"`,
        `"${inv.due_date}"`,
        inv.invoice_amount,
        inv.amount_paid,
        outstanding,
        inv.days_overdue,
        inv.status
      ];
      csv += row.join(',') + '\n';
    });

    // Create download link
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${customer.customer_name.replace(/[^a-z0-9]/gi, '_')}_Statement.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleDownloadImage = async () => {
    if (!reportRef.current) return;
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#f8fafc', // match bg-slate-50
      });
      const link = document.createElement('a');
      link.download = `${customer.customer_name.replace(/[^a-z0-9]/gi, '_')}_View.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Image download failed:', err);
      alert('Failed to generate image. Please try again.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
            <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            <h1 className="text-2xl font-bold text-slate-800">{customer.customer_name}</h1>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" onClick={handleDownloadStatement} title="Download CSV">
                <FileSpreadsheet className="w-4 h-4 mr-2" /> CSV
            </Button>
            <Button variant="outline" onClick={handleDownloadImage} title="Download Image">
                <ImageIcon className="w-4 h-4 mr-2" /> Image
            </Button>
        </div>
      </div>

      <div ref={reportRef} className="space-y-6 bg-slate-50 p-1 rounded-lg">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card title="Customer Info" className="md:col-span-1">
            <div className="space-y-3 text-sm">
                <div><span className="text-slate-500">Email:</span> <div className="font-medium">{customer.contact_email}</div></div>
                <div><span className="text-slate-500">Phone:</span> <div className="font-medium">{customer.phone}</div></div>
                <div><span className="text-slate-500">Region:</span> <div className="font-medium">{customer.region}</div></div>
                <div><span className="text-slate-500">Credit Terms:</span> <div className="font-medium">{customer.credit_terms} Days</div></div>
                <div>
                  <span className="text-slate-500">Risk Level:</span> 
                  <div className="mt-1 flex items-center gap-2">
                    <Badge type="risk" value={customer.risk_level}>{customer.risk_level}</Badge>
                    {/* Placeholder for Edit Risk functionality if needed in future, restricted to isAdmin */}
                  </div>
                </div>
            </div>
            </Card>

            <Card title="Collection Status" className="md:col-span-2">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 bg-slate-50 rounded-lg">
                        <div className="text-xs text-slate-500 uppercase">Outstanding</div>
                        <div className="text-2xl font-bold text-slate-800">${totalOutstanding.toLocaleString()}</div>
                    </div>
                    <div className="p-4 bg-rose-50 rounded-lg">
                        <div className="text-xs text-rose-500 uppercase">Overdue Amount</div>
                        <div className="text-2xl font-bold text-rose-700">
                            ${overdueInvoices.reduce((sum, i) => sum + (i.invoice_amount - i.amount_paid), 0).toLocaleString()}
                        </div>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                        <div className="text-xs text-slate-500 uppercase">Open Invoices</div>
                        <div className="text-2xl font-bold text-slate-800">{customerInvoices.filter(i => i.status !== InvoiceStatus.PAID).length}</div>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg">
                        <div className="text-xs text-slate-500 uppercase">Max Days Overdue</div>
                        <div className="text-2xl font-bold text-slate-800">
                            {Math.max(0, ...customerInvoices.map(i => i.days_overdue))}
                        </div>
                    </div>
                </div>
            </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
                <Card title="Invoices">
                    <div className="overflow-x-auto max-h-[500px]">
                        <table className="w-full text-left text-sm text-slate-600">
                        <thead className="bg-slate-50 text-xs uppercase font-medium text-slate-500 sticky top-0">
                            <tr>
                            <th className="px-4 py-3">Invoice #</th>
                            <th className="px-4 py-3">Due Date</th>
                            <th className="px-4 py-3 text-right">Amount</th>
                            <th className="px-4 py-3 text-right">Balance</th>
                            <th className="px-4 py-3 text-center">Days Overdue</th>
                            <th className="px-4 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {customerInvoices.length === 0 ? (
                                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">No invoices found.</td></tr>
                            ) : (
                                customerInvoices.map(inv => (
                                <tr key={inv.invoice_id}>
                                    <td className="px-4 py-3 font-medium">{inv.invoice_number}</td>
                                    <td className="px-4 py-3">{inv.due_date}</td>
                                    <td className="px-4 py-3 text-right">${inv.invoice_amount.toLocaleString()}</td>
                                    <td className="px-4 py-3 text-right font-medium text-slate-800">${(inv.invoice_amount - inv.amount_paid).toLocaleString()}</td>
                                    <td className="px-4 py-3 text-center">
                                        {inv.days_overdue > 0 ? <span className="text-rose-600 font-bold">{inv.days_overdue}</span> : '-'}
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge type="status" value={inv.status}>{inv.status}</Badge>
                                    </td>
                                </tr>
                                ))
                            )}
                        </tbody>
                        </table>
                    </div>
                </Card>
            </div>

            <div className="lg:col-span-1">
                <Card title="AI Email Composer" className="h-full bg-gradient-to-b from-white to-indigo-50/30">
                    {!canEdit ? (
                        <div className="text-center py-10 text-slate-500">
                            <AlertTriangle className="mx-auto w-8 h-8 mb-2 opacity-50"/>
                            Only Admins and Agents can generate emails.
                        </div>
                    ) : (
                        <div className="flex flex-col h-full">
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-slate-700 mb-1">Select Tone</label>
                                <Select value={emailTone} onChange={(e) => setEmailTone(e.target.value as any)}>
                                    <option value="Polite">Polite (Low Risk)</option>
                                    <option value="Firm">Firm (Medium Risk)</option>
                                    <option value="Urgent">Urgent (High Risk)</option>
                                </Select>
                            </div>
                            
                            <Button 
                                onClick={handleGenerateEmail} 
                                disabled={isGenerating || overdueInvoices.length === 0}
                                className="w-full mb-4"
                            >
                                {isGenerating ? 'Generating...' : overdueInvoices.length === 0 ? 'No Overdue Invoices' : 'Generate Reminder Email'}
                            </Button>

                            {generatedEmail && (
                                <div className="bg-white border border-slate-200 rounded-md p-4 text-sm flex-1 flex flex-col">
                                    <div className="mb-2 font-bold text-slate-800 border-b border-slate-100 pb-2">Subject: {generatedEmail.subject}</div>
                                    <div className="whitespace-pre-wrap text-slate-600 flex-1 overflow-y-auto max-h-60 mb-4 font-mono text-xs">
                                        {generatedEmail.body}
                                    </div>
                                    <Button variant="secondary" onClick={copyToClipboard} className="w-full text-xs">
                                        <Mail className="w-3 h-3 mr-2" /> Copy to Clipboard
                                    </Button>
                                </div>
                            )}
                            {!generatedEmail && !isGenerating && overdueInvoices.length > 0 && (
                                <div className="text-center text-slate-400 text-sm py-8 italic">
                                    Select a tone and click generate to draft a collections email using AI.
                                </div>
                            )}
                        </div>
                    )}
                </Card>
            </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerDetail;