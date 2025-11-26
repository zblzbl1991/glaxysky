import React, { ReactNode } from 'react';
import { Cost } from '../types';

export const Panel = ({ children, title, className = '' }: { children: ReactNode; title?: string; className?: string }) => (
  <div className={`bg-space-800 border border-space-700 rounded-lg shadow-lg overflow-hidden flex flex-col ${className}`}>
    {title && (
      <div className="bg-space-900/50 px-4 py-3 border-b border-space-700">
        <h3 className="text-space-highlight font-bold uppercase tracking-wider text-sm">{title}</h3>
      </div>
    )}
    <div className="p-4 flex-1">
      {children}
    </div>
  </div>
);

export const Button = ({ 
  onClick, 
  children, 
  disabled = false, 
  variant = 'primary',
  className = ''
}: { 
  onClick: () => void; 
  children: ReactNode; 
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
  className?: string;
}) => {
  const baseStyles = "px-4 py-2 rounded font-medium transition-all duration-200 flex items-center justify-center gap-2";
  const variants = {
    primary: "bg-space-accent hover:bg-space-highlight text-space-900 disabled:bg-slate-700 disabled:text-slate-500",
    secondary: "bg-transparent border border-space-accent text-space-accent hover:bg-space-accent/10 disabled:border-slate-700 disabled:text-slate-600",
    danger: "bg-space-danger/20 text-space-danger border border-space-danger hover:bg-space-danger hover:text-white"
  };

  return (
    <button 
      onClick={onClick} 
      disabled={disabled}
      className={`${baseStyles} ${variants[variant]} ${className} ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
    >
      {children}
    </button>
  );
};

export const ResourceCost = ({ costs }: { costs: Cost[] }) => (
  <div className="flex flex-wrap gap-2 text-xs mt-1">
    {costs.map((c, idx) => (
      <span key={idx} className="text-slate-400 bg-space-900 px-1.5 py-0.5 rounded border border-space-700">
        {c.amount.toLocaleString()} {c.resource}
      </span>
    ))}
  </div>
);

export const ProgressBar = ({ value, max, color = "bg-space-accent" }: { value: number, max: number, color?: string }) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="h-2 w-full bg-space-900 rounded-full overflow-hidden border border-space-700">
      <div 
        className={`h-full ${color} transition-all duration-300`} 
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
};
