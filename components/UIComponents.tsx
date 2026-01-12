
import React, { ReactNode } from 'react';
import { InvoiceStatus, RiskLevel } from '../types';
import { Check, AlertTriangle, Info, AlertCircle } from 'lucide-react';

export const Card: React.FC<{ children: ReactNode, className?: string, title?: string }> = ({ children, className = '', title }) => (
  <div className={`bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden ${className}`}>
    {title && <div className="px-6 py-4 border-b border-slate-100 font-semibold text-lg text-slate-800">{title}</div>}
    <div className="p-6">{children}</div>
  </div>
);

export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'outline' }> = ({ 
  children, variant = 'primary', className = '', ...props 
}) => {
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
    secondary: 'bg-slate-800 text-white hover:bg-slate-900',
    danger: 'bg-red-500 text-white hover:bg-red-600',
    outline: 'border border-slate-300 text-slate-700 hover:bg-slate-50'
  };
  
  return (
    <button 
      className={`px-4 py-2 rounded-md font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${variants[variant]} ${className}`} 
      {...props}
    >
      {children}
    </button>
  );
};

export const Badge: React.FC<{ children: ReactNode, type: 'status' | 'risk', value: string }> = ({ children, type, value }) => {
  let colorClass = 'bg-slate-100 text-slate-800';

  if (type === 'risk') {
    switch (value) {
      case RiskLevel.HIGH: colorClass = 'bg-red-100 text-red-800'; break;
      case RiskLevel.MEDIUM: colorClass = 'bg-yellow-100 text-yellow-800'; break;
      case RiskLevel.LOW: colorClass = 'bg-green-100 text-green-800'; break;
    }
  } else if (type === 'status') {
    switch (value) {
      case InvoiceStatus.PAID: colorClass = 'bg-emerald-100 text-emerald-800'; break;
      case InvoiceStatus.OVERDUE: colorClass = 'bg-rose-100 text-rose-800'; break;
      case InvoiceStatus.PARTIAL: colorClass = 'bg-orange-100 text-orange-800'; break;
      case InvoiceStatus.DISPUTED: colorClass = 'bg-purple-100 text-purple-800'; break;
      case InvoiceStatus.OPEN: colorClass = 'bg-blue-100 text-blue-800'; break;
    }
  }

  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${colorClass}`}>
      {children}
    </span>
  );
};

export const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input 
    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
    {...props}
  />
);

export const Select: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = (props) => (
  <select 
    className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm bg-white"
    {...props}
  >
    {props.children}
  </select>
);

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  type?: 'success' | 'error' | 'warning' | 'info';
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
  showCancel?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen, onClose, title, children, type = 'info', onConfirm, confirmText = 'OK', cancelText = 'Cancel', showCancel = false
}) => {
  if (!isOpen) return null;

  const icons = {
    success: <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 mb-4"><Check className="h-8 w-8 text-green-600" /></div>,
    error: <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 mb-4"><AlertCircle className="h-8 w-8 text-red-600" /></div>,
    warning: <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 mb-4"><AlertTriangle className="h-8 w-8 text-amber-600" /></div>,
    info: <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 mb-4"><Info className="h-8 w-8 text-blue-600" /></div>,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overflow-x-hidden bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-sm rounded-xl bg-white shadow-2xl transform transition-all scale-100">
        <div className="p-6 text-center">
            {icons[type]}
            <h3 className="mb-2 text-xl font-bold text-slate-800">{title}</h3>
            <div className="mb-6 text-sm text-slate-500 whitespace-pre-line leading-relaxed">
                {children}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                {showCancel && (
                    <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
                        {cancelText}
                    </Button>
                )}
                <Button 
                    variant={type === 'error' ? 'danger' : 'primary'} 
                    onClick={() => {
                        if (onConfirm) onConfirm();
                        else onClose();
                    }}
                    className="w-full sm:w-auto min-w-[100px]"
                >
                    {confirmText}
                </Button>
            </div>
        </div>
      </div>
    </div>
  );
}
