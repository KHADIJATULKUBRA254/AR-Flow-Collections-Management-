
import React, { useState } from 'react';
import { useData } from '../contexts/DataContext';
import { Card, Input, Select, Badge, Button } from '../components/UIComponents';
import { RiskLevel } from '../types';
import { Search, Eye } from 'lucide-react';

interface CustomerListProps {
  onSelectCustomer: (id: string) => void;
}

const CustomerList: React.FC<CustomerListProps> = ({ onSelectCustomer }) => {
  const { customers, invoices } = useData();
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('all');

  // Helper to get total outstanding for a customer
  const getOutstanding = (customerId: string) => {
    return invoices
      .filter(i => i.customer_id === customerId)
      .reduce((sum, i) => sum + (i.invoice_amount - i.amount_paid), 0);
  };

  const filteredCustomers = customers.filter(c => {
    const matchesSearch = c.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.contact_email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRisk = riskFilter === 'all' || c.risk_level === riskFilter;
    return matchesSearch && matchesRisk;
  }).sort((a, b) => getOutstanding(b.customer_id) - getOutstanding(a.customer_id)); // Sort by outstanding amount desc

  return (
    <Card title="Customers" className="h-full">
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input 
            placeholder="Search customers..." 
            className="pl-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="w-full md:w-48">
          <Select value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}>
            <option value="all">All Risk Levels</option>
            <option value={RiskLevel.LOW}>{RiskLevel.LOW}</option>
            <option value={RiskLevel.MEDIUM}>{RiskLevel.MEDIUM}</option>
            <option value={RiskLevel.HIGH}>{RiskLevel.HIGH}</option>
          </Select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-xs uppercase font-medium text-slate-500">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Region</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Risk Level</th>
              <th className="px-4 py-3 text-right">Total Outstanding</th>
              <th className="px-4 py-3 text-xs text-slate-400">Imported By</th>
              <th className="px-4 py-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredCustomers.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No customers found.</td></tr>
            ) : (
              filteredCustomers.map(customer => {
                const outstanding = getOutstanding(customer.customer_id);
                return (
                  <tr key={customer.customer_id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-800">{customer.customer_name}</td>
                    <td className="px-4 py-3">{customer.region}</td>
                    <td className="px-4 py-3">{customer.contact_email}</td>
                    <td className="px-4 py-3">
                      <Badge type="risk" value={customer.risk_level}>{customer.risk_level}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-700">
                      ${outstanding.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 truncate max-w-[120px]" title={customer.importedBy || 'Unknown'}>
                      {customer.importedBy || '-'}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Button variant="outline" className="py-1 px-3 text-xs" onClick={() => onSelectCustomer(customer.customer_id)}>
                        <Eye className="w-3 h-3 mr-1" /> View
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

export default CustomerList;
