// src/components/calculator/CalculationSection.tsx
// Collapsible section for grouping related calculations

import { useState, ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { CalculationStep } from '../../engine/calculationBreakdown';
import { FormulaDisplay } from './FormulaDisplay';

interface CalculationSectionProps {
    title: string;
    icon: ReactNode;
    steps: CalculationStep[];
    defaultExpanded?: boolean;
    summary?: ReactNode;
    accentColor?: string;
}

export const CalculationSection = ({
    title,
    icon,
    steps,
    defaultExpanded = false,
    summary,
    accentColor = 'blue',
}: CalculationSectionProps) => {
    const [expanded, setExpanded] = useState(defaultExpanded);

    const colorClasses = {
        blue: 'bg-blue-500',
        emerald: 'bg-emerald-500',
        purple: 'bg-purple-500',
        amber: 'bg-amber-500',
        rose: 'bg-rose-500',
    };

    const bgColor = colorClasses[accentColor as keyof typeof colorClasses] || colorClasses.blue;

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <button
                onClick={() => setExpanded(!expanded)}
                className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${bgColor} bg-opacity-10`}>
                        {icon}
                    </div>
                    <div className="text-left">
                        <h3 className="font-semibold text-slate-800">{title}</h3>
                        {summary && !expanded && (
                            <p className="text-sm text-slate-500 mt-0.5">{summary}</p>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">{steps.length} steps</span>
                    {expanded ? (
                        <ChevronDown className="w-5 h-5 text-slate-400" />
                    ) : (
                        <ChevronRight className="w-5 h-5 text-slate-400" />
                    )}
                </div>
            </button>

            {expanded && (
                <div className="px-5 pb-4 space-y-2 border-t border-slate-100 pt-3">
                    {steps.map((step, index) => (
                        <FormulaDisplay key={step.id || index} step={step} />
                    ))}
                </div>
            )}
        </div>
    );
};

export default CalculationSection;
