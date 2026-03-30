

import { X } from 'lucide-react';

interface ResultCardProps {
  title: string;
  val: number;
  label: string; // e.g., "Weekly Cost"
  subtitle: string;
  color: 'slate' | 'blue' | 'emerald' | 'purple';
  isWinner?: boolean;
  onClose?: () => void;
}

export const ResultCard = ({ title, val, label, subtitle, color, isWinner, onClose }: ResultCardProps) => {
  const formatCurrency = (v: number) =>
    new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(v);

  return (
    <div className={`p-5 rounded-2xl border transition-all relative overflow-hidden group ${isWinner
      ? `bg-${color}-50 border-${color}-500 shadow-md`
      : `bg-white border-slate-200 hover:border-${color}-300`
      }`}>
      {onClose && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="absolute top-2 right-2 p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 opacity-0 group-hover:opacity-100 transition-all z-20"
          title="Hide this card"
        >
          <X className="w-4 h-4" />
        </button>
      )}
      {isWinner && (
        <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-bold px-2 py-1 rounded-bl">
          BEST OPTION
        </div>
      )}
      <div className="relative z-10">
        <h3 className={`text-xs font-bold uppercase tracking-wider text-${color}-600 mb-1`}>{title}</h3>
        <div className="flex items-baseline gap-1 mb-1">
          <span className="text-2xl sm:text-3xl font-bold text-slate-800">{formatCurrency(val)}</span>
          <span className="text-xs text-slate-500 font-medium">/ {label.toLowerCase().replace(' cost', '')}</span>
        </div>
        <p className="text-xs text-slate-400 mb-4">{subtitle}</p>
        <div className={`pt-3 border-t ${isWinner ? `border-${color}-200` : 'border-slate-100'}`}>
          <div className="text-[10px] text-slate-400 font-medium text-center">
            Impact to Wallet ({label})
          </div>
        </div>
      </div>
    </div>
  );
};