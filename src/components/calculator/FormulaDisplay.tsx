// src/components/calculator/FormulaDisplay.tsx
// Component for rendering calculation formulas with highlighted values

import { CalculationStep, formatFormulaValue } from '../../engine/calculationBreakdown';

interface FormulaDisplayProps {
    step: CalculationStep;
    compact?: boolean;
}

export const FormulaDisplay = ({ step, compact = false }: FormulaDisplayProps) => {
    const { label, formula, inputs, result, unit, description, highlight } = step;

    if (compact) {
        return (
            <div className={`flex items-center justify-between py-1.5 px-2 rounded ${highlight ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}>
                <span className="text-sm text-slate-600">{label}</span>
                <span className={`font-mono text-sm font-medium ${highlight ? 'text-emerald-600' : 'text-slate-800'}`}>
                    {formatFormulaValue(result, unit)}
                </span>
            </div>
        );
    }

    return (
        <div className={`p-3 rounded-lg border ${highlight ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'}`}>
            <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-slate-700">{label}</span>
                <span className={`font-mono text-lg font-bold ${highlight ? 'text-emerald-600' : 'text-slate-800'}`}>
                    {formatFormulaValue(result, unit)}
                </span>
            </div>

            <div className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded mb-2">
                {formula}
            </div>

            {description && (
                <p className="text-xs text-slate-500 italic">{description}</p>
            )}

            {Object.keys(inputs).length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                    {Object.entries(inputs).map(([key, value]) => (
                        <span key={key} className="text-xs bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded">
                            {key}: <span className="font-mono">{typeof value === 'number' ? value.toLocaleString() : value}</span>
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
};

export default FormulaDisplay;
