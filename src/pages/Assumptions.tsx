import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Calendar, CheckCircle2, AlertTriangle, ShieldCheck, HelpCircle } from 'lucide-react';
import { getYearConfig } from '../data';
import { useCalculatorStore } from '../state/store';
import { FinancialYearMode } from '../data/types';
import { Tooltip } from '../components/ui/Tooltip';

export default function AssumptionsPage() {
    const storeMode = useCalculatorStore((s) => s.financialYearMode);
    // Allow manual toggling on this page to compare rules, defaulting to store setting
    const [viewMode, setViewMode] = useState<FinancialYearMode>(storeMode === 'hybrid' ? 'fy25_26' : storeMode);

    // Resolve Config
    const displayConfigId = viewMode === 'hybrid' ? 'fy25_26' : viewMode;
    const config = getYearConfig(displayConfigId);

    const { meta, tax, hecs, novated, super: superRules } = config;

    const formatCurrency = (val: number) => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(val);
    const formatPercent = (val: number) => new Intl.NumberFormat('en-AU', { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 2 }).format(val);

    // Helper for consistent label with tooltip
    const LabelWithTooltip = ({ label, tooltip }: { label: string, tooltip: string }) => (
        <div className="flex items-center gap-1.5">
            <span className="text-slate-600">{label}</span>
            <Tooltip content={tooltip}>
                <HelpCircle className="w-3 h-3 text-slate-400 cursor-help hover:text-blue-500 transition-colors" />
            </Tooltip>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-50 p-6 font-sans text-slate-800">
            <div className="max-w-5xl mx-auto space-y-8 pb-16">

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <Link to="/" className="flex items-center text-sm text-slate-500 hover:text-blue-600 mb-2">
                            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Calculator
                        </Link>
                        <h1 className="text-3xl font-bold text-slate-900">Calculation Assumptions</h1>
                        <p className="text-slate-500 mt-1">Source of Truth for <strong>{meta.label}</strong>.</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                        <div className="flex bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
                            <button
                                onClick={() => setViewMode('fy24_25')}
                                className={`px-4 py-2 text-xs font-bold rounded transition-all ${viewMode === 'fy24_25' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'}`}
                            >
                                FY 2024-25 (Current)
                            </button>
                            <button
                                onClick={() => setViewMode('fy25_26')}
                                className={`px-4 py-2 text-xs font-bold rounded transition-all ${viewMode === 'fy25_26' ? 'bg-blue-600 text-white shadow' : 'text-slate-500 hover:bg-slate-50'}`}
                            >
                                FY 2025-26 (Reform)
                            </button>
                        </div>
                        <a href={meta.atoLink} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                            Verify Source Data <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                    {/* 1. INCOME TAX */}
                    <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                            <h2 className="font-bold text-slate-800 flex items-center gap-2">
                                <ShieldCheck className="w-5 h-5 text-blue-500" /> Income Tax & Medicare
                            </h2>
                            <span className="text-xs font-mono bg-white border border-slate-200 px-2 py-1 rounded text-slate-500">
                                Medicare: {formatPercent(tax.medicareRate)}
                            </span>
                        </div>
                        <div className="p-0">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                                    <tr>
                                        <th className="px-6 py-3">Taxable Income Range</th>
                                        <th className="px-6 py-3">Tax Rate</th>
                                        <th className="px-6 py-3">Base Tax</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {tax.brackets.map((b, i) => (
                                        <tr key={i} className="hover:bg-slate-50/50">
                                            <td className="px-6 py-3 font-medium text-slate-700">
                                                {i === 0 ? '$0' : formatCurrency(tax.brackets[i - 1].limit + 1)}
                                                {' - '}
                                                {b.limit === Infinity ? 'Over' : formatCurrency(b.limit)}
                                            </td>
                                            <td className="px-6 py-3 text-slate-600">{formatPercent(b.rate)}</td>
                                            <td className="px-6 py-3 text-slate-500 font-mono text-xs">{formatCurrency(b.base)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* 2. HECS / HELP DEBT */}
                    <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50">
                            <h2 className="font-bold text-slate-800 flex items-center gap-2">
                                <Calendar className="w-5 h-5 text-purple-500" /> HECS / HELP Repayments
                            </h2>
                            <p className="text-xs text-slate-500 mt-1">
                                Method: <strong className="uppercase text-slate-700">{hecs.method} System</strong>
                                {hecs.method === 'marginal' && " (Universities Accord Reform)"}
                            </p>
                        </div>

                        {hecs.method === 'marginal' && hecs.marginal ? (
                            <div className="p-6 space-y-4">
                                <div className="bg-purple-50 text-purple-900 p-4 rounded-lg text-sm border border-purple-100">
                                    <strong>Marginal Rate Calculation:</strong><br />
                                    Repayments are calculated only on the income <em>exceeding</em> the threshold, similar to income tax.
                                </div>
                                <ul className="space-y-3 text-sm">
                                    <li className="flex justify-between border-b border-slate-100 pb-2">
                                        <span className="text-slate-600">Exempt Threshold</span>
                                        <span className="font-mono font-bold">{formatCurrency(hecs.marginal.threshold)}</span>
                                    </li>
                                    {hecs.marginal.rates.map((r, i) => (
                                        <li key={i} className="flex justify-between border-b border-slate-100 pb-2">
                                            <span className="text-slate-600">
                                                Marginal Rate ({formatCurrency(hecs.marginal!.threshold)} - {formatCurrency(r.limit)})
                                            </span>
                                            <span className="font-mono font-bold text-purple-600">{formatPercent(r.rate)}</span>
                                        </li>
                                    ))}
                                    <li className="flex justify-between pt-2">
                                        <span className="text-slate-600 flex items-center gap-1">
                                            Reversion Threshold <AlertTriangle className="w-3 h-3 text-amber-500" />
                                        </span>
                                        <span className="font-mono font-bold text-amber-600">{formatCurrency(hecs.marginal.reversionThreshold)}</span>
                                    </li>
                                </ul>
                                <p className="text-[10px] text-slate-400">
                                    *At the reversion threshold, calculation reverts to {formatPercent(hecs.marginal.reversionRate)} of TOTAL income.
                                </p>
                            </div>
                        ) : (
                            <div className="p-0 h-64 overflow-y-auto scrollbar-thin">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold sticky top-0">
                                        <tr>
                                            <th className="px-6 py-2">Repayment Income</th>
                                            <th className="px-6 py-2">Rate (Whole Income)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {hecs.brackets?.map((b, i) => (
                                            <tr key={i} className="hover:bg-slate-50/50">
                                                <td className="px-6 py-2 text-slate-600">
                                                    Below {formatCurrency(b.limit)}
                                                </td>
                                                <td className="px-6 py-2 font-mono text-purple-600">{formatPercent(b.rate)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    {/* 3. NOVATED LEASE RULES */}
                    <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden lg:col-span-2">
                        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                            <h2 className="font-bold text-slate-800 flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 text-emerald-500" /> Novated Lease & FBT Rules
                            </h2>
                        </div>
                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

                            {/* LCT */}
                            <div className="space-y-3">
                                <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Luxury Car Tax (LCT)</h3>
                                <ul className="text-sm space-y-2">
                                    <li className="flex justify-between">
                                        <LabelWithTooltip
                                            label="Threshold (Efficient)"
                                            tooltip="Price limit for fuel-efficient cars before Luxury Car Tax (33%) applies to the excess value."
                                        />
                                        <span className="font-mono font-medium">{formatCurrency(novated.lctThresholdEv)}</span>
                                    </li>
                                    <li className="flex justify-between">
                                        <LabelWithTooltip
                                            label="Threshold (Other)"
                                            tooltip="Price limit for standard cars (Petrol/Diesel) before Luxury Car Tax (33%) applies."
                                        />
                                        <span className="font-mono font-medium">{formatCurrency(novated.lctThresholdIce)}</span>
                                    </li>
                                    <li className="flex justify-between pt-2 border-t border-slate-100">
                                        <LabelWithTooltip
                                            label="Efficient Definition"
                                            tooltip="Maximum fuel consumption allowed to qualify for the higher 'Fuel Efficient' LCT threshold."
                                        />
                                        <span className={`font-mono font-bold ${novated.lctEfficiencyCutoff < 5 ? 'text-emerald-600' : 'text-slate-600'}`}>
                                            &lt; {novated.lctEfficiencyCutoff}L / 100km
                                        </span>
                                    </li>
                                </ul>
                            </div>

                            {/* FBT */}
                            <div className="space-y-3">
                                <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Fringe Benefits Tax</h3>
                                <ul className="text-sm space-y-2">
                                    <li className="flex justify-between">
                                        <LabelWithTooltip
                                            label="Statutory Rate"
                                            tooltip="Standard flat rate (20%) applied to the car's base value to calculate the taxable fringe benefit."
                                        />
                                        <span className="font-mono font-medium">{formatPercent(novated.fbtStatutoryRate)}</span>
                                    </li>
                                    <li className="flex justify-between">
                                        <LabelWithTooltip
                                            label="EV Exemption"
                                            tooltip="100% FBT exemption for Electric Vehicles first held after 1 July 2022 and under the LCT threshold."
                                        />
                                        <span className={`font-bold ${novated.fbtEvExempt ? 'text-emerald-600' : 'text-red-500'}`}>
                                            {novated.fbtEvExempt ? 'AVAILABLE' : 'EXPIRED'}
                                        </span>
                                    </li>
                                    <li className="flex justify-between">
                                        <LabelWithTooltip
                                            label="PHEV Exemption"
                                            tooltip="FBT exemption for Plug-in Hybrids. Sunsets on 1 April 2025 unless a binding commitment existed prior."
                                        />
                                        <span className={`font-bold ${novated.fbtPhevExempt ? 'text-emerald-600' : 'text-amber-600'}`}>
                                            {novated.fbtPhevExempt ? 'AVAILABLE' : 'SUNSET (Grandfather only)'}
                                        </span>
                                    </li>
                                </ul>
                            </div>

                            {/* SUPER */}
                            <div className="space-y-3">
                                <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">Superannuation</h3>
                                <ul className="text-sm space-y-2">
                                    <li className="flex justify-between">
                                        <LabelWithTooltip
                                            label="Guarantee Rate"
                                            tooltip="Mandatory percentage of your ordinary time earnings that your employer must contribute to super."
                                        />
                                        <span className="font-mono font-medium">{formatPercent(superRules.rate)}</span>
                                    </li>
                                    <li className="flex justify-between">
                                        <LabelWithTooltip
                                            label="Quarterly Cap"
                                            tooltip="Maximum quarterly income base for super. Employers are not required to pay super on income above this amount."
                                        />
                                        <span className="font-mono font-medium">{formatCurrency(superRules.quarterlyCap)}</span>
                                    </li>
                                    <li className="flex justify-between pt-2 border-t border-slate-100">
                                        <LabelWithTooltip
                                            label="Annualized Cap"
                                            tooltip="The approximate annual salary equivalent of the quarterly maximum contribution base."
                                        />
                                        <span className="font-mono font-medium">{formatCurrency(superRules.quarterlyCap * 4)}</span>
                                    </li>
                                </ul>
                            </div>

                        </div>
                    </section>

                </div>
            </div>
        </div>
    );
}