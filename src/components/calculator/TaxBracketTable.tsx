// src/components/calculator/TaxBracketTable.tsx
// Visual table showing tax bracket breakdown

import { TaxBracketStep } from '../../engine/calculationBreakdown';

interface TaxBracketTableProps {
    brackets: TaxBracketStep[];
    grossIncome: number;
    totalTax: number;
}

const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(val);

const formatPercent = (val: number) =>
    new Intl.NumberFormat('en-AU', { style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(val);

export const TaxBracketTable = ({ brackets, grossIncome, totalTax }: TaxBracketTableProps) => {
    return (
        <div className="overflow-hidden rounded-lg border border-slate-200">
            <table className="w-full text-sm">
                <thead className="bg-slate-50">
                    <tr>
                        <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Bracket</th>
                        <th className="px-4 py-2 text-left text-xs font-semibold text-slate-500 uppercase">Income Range</th>
                        <th className="px-4 py-2 text-right text-xs font-semibold text-slate-500 uppercase">Rate</th>
                        <th className="px-4 py-2 text-right text-xs font-semibold text-slate-500 uppercase">Taxable</th>
                        <th className="px-4 py-2 text-right text-xs font-semibold text-slate-500 uppercase">Tax</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {brackets.map((b) => (
                        <tr key={b.bracketNumber} className="hover:bg-slate-50">
                            <td className="px-4 py-2 text-slate-600">{b.bracketNumber}</td>
                            <td className="px-4 py-2 text-slate-700">
                                {formatCurrency(b.rangeStart)} – {formatCurrency(b.rangeEnd)}
                            </td>
                            <td className="px-4 py-2 text-right font-mono text-slate-600">{formatPercent(b.rate)}</td>
                            <td className="px-4 py-2 text-right font-mono text-slate-600">{formatCurrency(b.taxableInBracket)}</td>
                            <td className="px-4 py-2 text-right font-mono font-medium text-slate-800">
                                {formatCurrency(b.taxInBracket)}
                            </td>
                        </tr>
                    ))}
                </tbody>
                <tfoot className="bg-emerald-50">
                    <tr>
                        <td colSpan={4} className="px-4 py-3 text-right font-semibold text-slate-700">
                            Total Income Tax on {formatCurrency(grossIncome)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700 text-lg">
                            {formatCurrency(totalTax)}
                        </td>
                    </tr>
                </tfoot>
            </table>
        </div>
    );
};

export default TaxBracketTable;
