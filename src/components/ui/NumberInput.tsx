
import { HelpCircle } from 'lucide-react';
import { Tooltip } from './Tooltip';

interface NumberInputProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
  prefix?: string;
  suffix?: string;
  step?: number;
  min?: number;
  tooltip?: string;
  disabled?: boolean;
}

export const NumberInput = ({
  label, value, onChange, prefix = "$", suffix, step = 1, min = 0, tooltip, disabled
}: NumberInputProps) => (
  <div className={disabled ? "opacity-50" : ""}>
    <div className="flex items-center gap-1.5 mb-1.5">
      <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
        {label}
      </label>
      {tooltip && (
        <Tooltip content={tooltip}>
          <HelpCircle className="w-3 h-3 text-slate-400 cursor-help hover:text-blue-500 transition-colors" />
        </Tooltip>
      )}
    </div>
    <div className="relative">
      {prefix && <span className="absolute left-3 top-2.5 text-slate-400 text-sm">{prefix}</span>}
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        disabled={disabled}
        className={`w-full ${prefix ? 'pl-7' : 'pl-3'} pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none transition-all`}
        step={step}
        min={min}
      />
      {suffix && <span className="absolute right-3 top-2.5 text-slate-400 text-xs">{suffix}</span>}
    </div>
  </div>
);