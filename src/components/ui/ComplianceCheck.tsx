import { AlertCircle, HelpCircle } from 'lucide-react';
import { Tooltip } from './Tooltip';

interface ComplianceCheckProps {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  warningIfOff?: string;
  tooltip?: string;
  disabled?: boolean;
}

export const ComplianceCheck = ({ label, checked, onChange, warningIfOff, tooltip, disabled }: ComplianceCheckProps) => (
  <div className={`flex items-start gap-3 p-3 rounded-lg border transition-all ${!checked ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'} ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
    <div className="pt-0.5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
        className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
      />
    </div>
    <div className="flex-1">
      <div className="flex items-center gap-1.5">
        <div className="text-sm font-medium text-slate-700">{label}</div>
        {tooltip && (
          <Tooltip content={tooltip}>
            <HelpCircle className="w-3 h-3 text-slate-400 cursor-help hover:text-blue-500 transition-colors" />
          </Tooltip>
        )}
      </div>
      {!checked && warningIfOff && (
        <div className="text-xs text-amber-700 mt-1 flex items-center gap-1">
          <AlertCircle className="w-3 h-3" /> {warningIfOff}
        </div>
      )}
    </div>
  </div>
);