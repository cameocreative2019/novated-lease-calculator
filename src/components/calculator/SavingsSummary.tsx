// src/components/calculator/SavingsSummary.tsx
// Visual summary card showing total savings breakdown

import { TrendingUp, TrendingDown, DollarSign, Percent, Receipt } from 'lucide-react';

interface SavingsSummaryProps {
    incomeTaxSaved: number;
    medicareSaved: number;
    hecsDifference: number;
    gstSaved: number;
    totalTaxSaved: number;
    netBenefit: number;
    termYears: number;
}

const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(val);

export const SavingsSummary = ({
    incomeTaxSaved,
    medicareSaved,
    hecsDifference,
    gstSaved,
    totalTaxSaved,
    termYears,
}: SavingsSummaryProps) => {
    const isPositive = totalTaxSaved > 0;

    return (
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-200 p-5">
            <div className="flex items-center gap-2 mb-4">
                {isPositive ? (
                    <TrendingUp className="w-6 h-6 text-emerald-600" />
                ) : (
                    <TrendingDown className="w-6 h-6 text-rose-600" />
                )}
                <h3 className="font-bold text-lg text-slate-800">Tax Savings Summary</h3>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-white rounded-lg p-3 border border-emerald-100">
                    <div className="flex items-center gap-2 mb-1">
                        <Receipt className="w-4 h-4 text-blue-500" />
                        <span className="text-xs text-slate-500 uppercase font-semibold">Income Tax</span>
                    </div>
                    <p className="font-mono text-lg font-bold text-slate-800">{formatCurrency(incomeTaxSaved)}</p>
                    <p className="text-xs text-slate-400">{formatCurrency(incomeTaxSaved / termYears)}/year</p>
                </div>

                <div className="bg-white rounded-lg p-3 border border-emerald-100">
                    <div className="flex items-center gap-2 mb-1">
                        <Percent className="w-4 h-4 text-purple-500" />
                        <span className="text-xs text-slate-500 uppercase font-semibold">Medicare</span>
                    </div>
                    <p className="font-mono text-lg font-bold text-slate-800">{formatCurrency(medicareSaved)}</p>
                    <p className="text-xs text-slate-400">{formatCurrency(medicareSaved / termYears)}/year</p>
                </div>

                <div className="bg-white rounded-lg p-3 border border-emerald-100">
                    <div className="flex items-center gap-2 mb-1">
                        <DollarSign className="w-4 h-4 text-amber-500" />
                        <span className="text-xs text-slate-500 uppercase font-semibold">GST Saved</span>
                    </div>
                    <p className="font-mono text-lg font-bold text-slate-800">{formatCurrency(gstSaved)}</p>
                    <p className="text-xs text-slate-400">{formatCurrency(gstSaved / termYears)}/year</p>
                </div>
            </div>

            {hecsDifference !== 0 && (
                <div className="mb-4 p-3 bg-white rounded-lg border border-amber-200">
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">HECS Impact</span>
                        <span className={`font-mono font-bold ${hecsDifference > 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {hecsDifference > 0 ? '+' : ''}{formatCurrency(hecsDifference)}
                        </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                        {hecsDifference > 0
                            ? 'You pay less HECS due to lower taxable income'
                            : 'RFBA increases your repayment income'}
                    </p>
                </div>
            )}

            <div className="pt-4 border-t border-emerald-200">
                <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">Total Tax Saved ({termYears} years)</span>
                    <span className={`font-mono text-2xl font-bold ${isPositive ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {formatCurrency(totalTaxSaved)}
                    </span>
                </div>
                <p className="text-sm text-slate-500 mt-2">
                    That's <span className="font-semibold text-emerald-600">{formatCurrency(totalTaxSaved / termYears)}</span> per year or{' '}
                    <span className="font-semibold text-emerald-600">{formatCurrency(totalTaxSaved / termYears / 52)}</span> per week
                </p>
            </div>
        </div>
    );
};

export default SavingsSummary;
