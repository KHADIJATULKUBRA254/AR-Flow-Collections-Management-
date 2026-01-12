import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import CustomerList from './pages/CustomerList';
import CustomerDetail from './pages/CustomerDetail';
import InvoiceLedger from './pages/InvoiceLedger';
import ImportData from './pages/ImportData';
import AuthPage from './components/AuthPage';

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500">Loading...</div>;
  }

  if (!user) {
    return <AuthPage />;
  }

  const handleNavigate = (page: string) => {
    setActivePage(page);
    if (page !== 'customers') setSelectedCustomerId(null);
  };

  const handleSelectCustomer = (id: string) => {
    setSelectedCustomerId(id);
    // We stay on the "customers" page logically, but render detail
  };

  const renderContent = () => {
    if (activePage === 'customers' && selectedCustomerId) {
      return <CustomerDetail customerId={selectedCustomerId} onBack={() => setSelectedCustomerId(null)} />;
    }

    switch (activePage) {
      case 'dashboard': return <Dashboard />;
      case 'customers': return <CustomerList onSelectCustomer={handleSelectCustomer} />;
      case 'invoices': return <InvoiceLedger />;
      case 'import': return <ImportData />;
      default: return <Dashboard />;
    }
  };

  return (
    <Layout activePage={activePage} onNavigate={handleNavigate}>
      {renderContent()}
    </Layout>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <DataProvider>
        <AppContent />
      </DataProvider>
    </AuthProvider>
  );
};

export default App;