import React, { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { LayoutDashboard, Users, FileText, Upload, LogOut, Shield, User as UserIcon } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  activePage: string;
  onNavigate: (page: string) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activePage, onNavigate }) => {
  const { role, user, logout } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'customers', label: 'Customers', icon: <Users size={20} /> },
    { id: 'invoices', label: 'AR Ledger', icon: <FileText size={20} /> },
    { id: 'import', label: 'Import Data', icon: <Upload size={20} />, role: UserRole.ADMIN },
  ];

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col fixed h-full z-10 hidden md:flex">
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center gap-2 text-indigo-400 font-bold text-xl">
             <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center text-white">AR</div>
             Flow
          </div>
          <div className="text-xs text-slate-500 mt-1">Collections Management</div>
        </div>
        
        <nav className="flex-1 py-6 px-3 space-y-1">
          {navItems.map(item => {
             if (item.role && role !== item.role) return null;
             return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  activePage === item.id 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' 
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
             );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950">
           <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400">
                 <UserIcon size={16} />
              </div>
              <div className="flex-1 overflow-hidden">
                 <div className="text-sm font-medium text-white truncate">{user?.email}</div>
                 <div className="flex items-center gap-1 text-xs text-indigo-400">
                    <Shield size={10} />
                    <span className="uppercase">{role}</span>
                 </div>
              </div>
           </div>
           <button 
             onClick={logout}
             className="w-full flex items-center justify-center gap-2 text-xs text-slate-400 hover:text-white hover:bg-slate-800 py-2 rounded transition-colors"
           >
             <LogOut size={14} /> Sign Out
           </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto">
         {/* Mobile Header */}
         <div className="md:hidden flex justify-between items-center mb-6 bg-white p-4 rounded-lg shadow-sm">
            <div className="font-bold text-slate-800">AR Flow</div>
            <div className="flex items-center gap-3">
              <select 
                value={activePage} 
                onChange={(e) => onNavigate(e.target.value)}
                className="text-sm bg-slate-100 rounded px-2 py-1"
              >
                {navItems.map(i => (!i.role || role === i.role) && <option key={i.id} value={i.id}>{i.label}</option>)}
              </select>
              <button onClick={logout} className="text-slate-500"><LogOut size={18}/></button>
            </div>
         </div>

         <div className="max-w-7xl mx-auto">
            {children}
         </div>
      </main>
    </div>
  );
};

export default Layout;