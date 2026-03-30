// src/pages/Calculations.tsx
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowLeft,
    Calculator,
    CreditCard,
    DollarSign,
    Fuel,
    Landmark,
    PieChart,
    Scale,
    Zap,
    CheckCircle2
} from 'lucide-react';

import { useCalculatorStore } from '../state/store';
import { useCalculator } from '../hooks/useCalculator';
import { generateDetailedBreakdown } from '../engine/calculationBreakdown';
import { CalculationSection } from '../components/calculator/CalculationSection';
import { DownloadResultsButton } from '../components/calculator/DownloadResultsButton';

// --- VISUAL HELPERS ---
const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 }).format(val);

const NarrativeStep = ({ 
    number, 
    title, 
    description, 
    icon: Icon, 
    colorClass, 
    bgClass, 
    children, 
    isLast = false 
}: any) => (
    <div className="relative pl-8 md:pl-12 pb-12">
        {/* Vertical Timeline Line */}
        {!isLast && (
            <div className="absolute left-4 md:left-6 top-10 bottom-0 w-0.5 bg-slate-200" />
        )}
        
        {/* Step Number Bubble */}
        <div className={`absolute left-0 top-0 w-8 h-8 md:w-12 md:h-12 rounded-full ${bgClass} border-4 border-white shadow-sm flex items-center justify-center z-10`}>
            <span className={`font-bold ${colorClass} text-xs md:text-sm`}>{number}</span>
        </div>

        {/* Content */}
        <div className="space-y-4">
            <div>
                <div className="flex items-center gap-2 mb-1">
                    <div className={`p-1.5 rounded-md ${bgClass} bg-opacity-20`}>
                        <Icon className={`w-4 h-4 ${colorClass}`} />
                    </div>
                    <h2 className="text-lg md:text-xl font-bold text-slate-800">{title}</h2>
                </div>
                <p className="text-sm text-slate-500 leading-relaxed max-w-2xl">
                    {description}
                </p>
            </div>

            {/* The Actual Math Section */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden transition-all hover:shadow-md">
                {children}
            </div>
        </div>
    </div>
);

export default function CalculationsPage() {
    const store = useCalculatorStore();
    const { breakdown, config, results } = useCalculator();

    // Generate strict "Source of Truth" steps from the engine
    const steps = useMemo(() => 
        generateDetailedBreakdown(store, { result: results, breakdown }, config), 
    [store, breakdown, results, config]);

    if (!breakdown || !breakdown.finance) return <div className="p-12 text-center text-slate-400">Loading Calculation Engine...</div>;

    // --- FIX: Define year1 here ---
    const year1 = breakdown.yearByYear[0]; 

    const netTaxSaved = breakdown.totals.totalTaxSaved / store.leaseTerm;
    const netGstSaved = breakdown.totals.totalGstSaved / store.leaseTerm;
    const totalBenefit = netTaxSaved + netGstSaved + (steps.ev[2]?.result || 0);

    return (
        <div className="min-h-screen bg-slate-50/50 font-sans text-slate-800">
            {/* --- TOP NAV --- */}
            <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 py-3">
                <div className="max-w-4xl mx-auto flex items-center justify-between">
                    <Link to="/" className="flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors text-sm font-medium">
                        <ArrowLeft className="w-4 h-4" /> 
                        <span className="hidden sm:inline">Back to Calculator</span>
                    </Link>
                    <div className="flex items-center gap-3">
                        <span className="text-xs font-mono text-slate-400 hidden sm:inline">
                            {config.meta.id.toUpperCase()} RULES
                        </span>
                        <DownloadResultsButton results={results} inputs={store} />
                    </div>
                </div>
            </div>

            <div className="max-w-3xl mx-auto px-4 py-8 md:py-12">
                
                {/* --- HEADER --- */}
                <div className="mb-12 text-center">
                    <div className="inline-flex items-center justify-center p-3 bg-blue-50 rounded-2xl mb-4">
                        <Calculator className="w-8 h-8 text-blue-600" />
                    </div>
                    <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2">
                        How it works
                    </h1>
                    <p className="text-slate-500 max-w-lg mx-auto">
                        A step-by-step trace of your exact numbers. We follow the money from the car dealer to your final paycheck.
                    </p>
                </div>

                {/* --- NARRATIVE TIMELINE --- */}
                <div className="relative">

                    {/* STEP 1: FINANCE */}
                    <NarrativeStep
                        number="1"
                        title="Structure the Loan"
                        description="First, we determine the amount to borrow. We remove GST (claimed by your employer) and establish the Residual Value (balloon) you'll owe at the end."
                        icon={Landmark}
                        bgClass="bg-blue-100"
                        colorClass="text-blue-700"
                    >
                        <CalculationSection 
                            title="Loan Principles" 
                            icon={<CreditCard className="w-5 h-5 text-blue-600"/>}
                            steps={steps.finance}
                            defaultExpanded={true}
                            accentColor="blue"
                            summary={`Principal: ${formatCurrency(steps.finance[1].result)}`}
                        />
                    </NarrativeStep>

                    {/* STEP 2: BUDGETING */}
                    <NarrativeStep
                        number="2"
                        title="Package & Budget"
                        description="We combine the loan repayments with your estimated running costs. Since your employer pays these expenses, they claim the GST back, so we only deduct the 'Ex-GST' amount from your package."
                        icon={Fuel}
                        bgClass="bg-amber-100"
                        colorClass="text-amber-700"
                    >
                        <CalculationSection 
                            title="Annual Packaging Costs" 
                            icon={<Scale className="w-5 h-5 text-amber-600"/>}
                            steps={steps.packaging}
                            defaultExpanded={true}
                            accentColor="amber"
                            summary={`Total Package: ${formatCurrency(steps.packaging[2].result)}/yr`}
                        />
                    </NarrativeStep>

                    {/* STEP 3: FBT (The "Gotcha") */}
                    <NarrativeStep
                        number="3"
                        title="FBT Compliance"
                        description="Because a car is a 'Benefit', FBT usually applies. We use the 'Employee Contribution Method' (ECM) to reduce this liability to $0. This contribution comes out of your POST-TAX pay."
                        icon={PieChart}
                        bgClass="bg-purple-100"
                        colorClass="text-purple-700"
                    >
                        <CalculationSection 
                            title="FBT Liability Logic" 
                            icon={<PieChart className="w-5 h-5 text-purple-600"/>}
                            steps={steps.fbt}
                            defaultExpanded={true}
                            accentColor="purple"
                            summary={store.vehicleType === 'electric' && store.fbtFirstUsedCheck 
                                ? "Result: FBT Exempt (No Contribution)" 
                                : `Contribution: ${formatCurrency(steps.fbt[1].result)}/yr`}
                        />
                    </NarrativeStep>

                    {/* STEP 4: EV CREDITS (Conditional) */}
                    {steps.ev.length > 0 && (
                        <NarrativeStep
                            number="4"
                            title="EV Tax Credits"
                            description="For EVs, the ATO allows you to claim a flat 4.2c/km rate for home charging, even if your actual electricity cost is lower. The difference is tax-free profit."
                            icon={Zap}
                            bgClass="bg-yellow-100"
                            colorClass="text-yellow-700"
                        >
                            <CalculationSection 
                                title="Charging Arbitrage" 
                                icon={<Zap className="w-5 h-5 text-yellow-600"/>}
                                steps={steps.ev}
                                defaultExpanded={true}
                                accentColor="amber"
                                summary={`Tax-Free Profit: ${formatCurrency(steps.ev[2].result)}`}
                            />
                        </NarrativeStep>
                    )}

                    {/* STEP 5: FINAL TAX */}
                    <NarrativeStep
                        number={steps.ev.length > 0 ? "5" : "4"}
                        title="Tax & Take Home Pay"
                        description="Finally, we calculate your new tax bill. The 'Pre-Tax Deduction' (Step 2) significantly lowers your taxable income, reducing your Income Tax and Medicare Levy."
                        icon={DollarSign}
                        bgClass="bg-emerald-100"
                        colorClass="text-emerald-700"
                        isLast={true}
                    >
                        <CalculationSection 
                            title="Taxable Income Adjustment" 
                            icon={<DollarSign className="w-5 h-5 text-emerald-600"/>}
                            steps={steps.tax}
                            defaultExpanded={true}
                            accentColor="emerald"
                            summary={`Taxable Income: ${formatCurrency(steps.tax[0].result)}`}
                        />
                    </NarrativeStep>

                </div>

                {/* --- FINAL RECEIPT --- */}
                <div className="mt-12 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
                    <div className="bg-slate-900 px-6 py-4 flex items-center gap-3">
                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                        <div>
                            <h2 className="text-white font-bold text-lg">Total Savings Receipt</h2>
                            <p className="text-slate-400 text-xs">Annual Benefit vs Paying Cash</p>
                        </div>
                    </div>
                    
                    <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-8 text-center divide-y md:divide-y-0 md:divide-x divide-slate-100">
                        <div className="pb-4 md:pb-0">
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Income Tax Saved</div>
                            <div className="text-3xl font-mono font-bold text-emerald-600">
                                {formatCurrency(netTaxSaved)}
                            </div>
                            <p className="text-xs text-slate-400 mt-2 px-4">
                                Due to Pre-Tax Deduction of {formatCurrency(year1.preTaxDeduction)}
                            </p>
                        </div>
                        
                        <div className="py-4 md:py-0">
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">GST Saved</div>
                            <div className="text-3xl font-mono font-bold text-blue-600">
                                {formatCurrency(netGstSaved)}
                            </div>
                            <p className="text-xs text-slate-400 mt-2 px-4">
                                Input Tax Credits on Car Purchase + Running Costs
                            </p>
                        </div>

                        <div className="pt-4 md:pt-0">
                            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Total Annual Benefit</div>
                            <div className="text-3xl font-mono font-bold text-slate-800">
                                {formatCurrency(totalBenefit)}
                            </div>
                            <p className="text-xs text-slate-400 mt-2 px-4">
                                Tax + GST {steps.ev.length > 0 ? '+ EV Credits' : ''}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="text-center mt-8 pb-12">
                     <p className="text-sm text-slate-400">
                        Calculations verified against <strong>{config.meta.label}</strong> tax scales.
                     </p>
                </div>

            </div>
        </div>
    );
}