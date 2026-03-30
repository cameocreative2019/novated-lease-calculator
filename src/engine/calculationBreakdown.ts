// src/engine/calculationBreakdown.ts
import { FinancialYearConfig } from '../data/types';
import { CalculatorStateV1 } from '../state/schema';
import { ComparisonResultWithBreakdown } from './types';
import { calculateHecs } from './taxes';
import { pmt } from './loan';

export interface CalculationStep {
    id: string;
    label: string;
    formula: string;
    result: number;
    unit?: 'currency' | 'percent' | 'number';
    description?: string;
    inputs: Record<string, string | number>;
    highlight?: boolean;
}

export const formatFormulaValue = (val: number, unit?: string) => {
    if (unit === 'percent') return `${(val * 100).toFixed(2)}%`;
    if (unit === 'currency') return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(val);
    if (unit === 'number') return val.toLocaleString(undefined, { maximumFractionDigits: 4 });
    return val.toLocaleString();
};

export const generateDetailedBreakdown = (
    state: CalculatorStateV1,
    results: ComparisonResultWithBreakdown,
    config: FinancialYearConfig
): Record<string, CalculationStep[]> => {

    const { finance, yearByYear } = results.breakdown;
    const year1 = yearByYear[0];
    const rules = config.novated;

    // --- PHASE 1: LOAN STRUCTURE & GST ---
    const gstOnPrice = state.carPrice / 11;
    const maxGstClaim = rules.maxGstClaim;
    const actualGstClaim = state.isDealerPurchase ? Math.min(gstOnPrice, maxGstClaim) : 0;

    // Check if establishment fee is financed
    const estFee = state.establishmentFee;
    const isFeeFinanced = state.financeEstablishmentFee;
    const principal = state.carPrice - actualGstClaim + (isFeeFinanced ? estFee : 0);

    const financeSteps: CalculationStep[] = [
        {
            id: 'gst-itc',
            label: 'GST Input Tax Credit',
            formula: `Min(Price ÷ 11, Cap)`,
            inputs: {
                'Price': state.carPrice,
                'Raw GST': gstOnPrice.toFixed(2),
                'ATO Cap': maxGstClaim
            },
            result: actualGstClaim,
            unit: 'currency',
            description: state.isDealerPurchase ? "Employer claims GST. Cap applies to luxury vehicles." : "No GST claim for private sales."
        },
        {
            id: 'amount-financed',
            label: 'Amount Financed (Principal)',
            formula: `Price - GST Claim ${isFeeFinanced ? '+ Financed Fee' : ''}`,
            inputs: {
                'Price': state.carPrice,
                'GST Claim': actualGstClaim.toFixed(2),
                ...(isFeeFinanced ? { 'Est. Fee': estFee } : {})
            },
            result: principal,
            unit: 'currency',
            highlight: true
        },
        {
            id: 'residual-calc',
            label: 'Residual Value (Balloon)',
            formula: `Base Price × ATO Rate (${(rules.atoResiduals[state.leaseTerm] * 100).toFixed(2)}%)`,
            inputs: {
                'Base Price': state.carPrice - actualGstClaim, // ATO applies % to the cost base
                'Term': `${state.leaseTerm} Years`
            },
            result: finance.residual,
            unit: 'currency'
        },
        {
            id: 'pmt-calc',
            label: 'Monthly Finance Payment',
            formula: `PMT(Rate, Term, Principal, -Residual)`,
            inputs: {
                'Rate': `${state.leaseRate}%`,
                'Term': `${state.leaseTerm * 12} mths`,
                'Principal': principal.toFixed(0),
                'Residual (Ex-GST)': (finance.residual / 1.1).toFixed(0)
            },
            result: finance.monthlyPayment,
            unit: 'currency',
            description: "Standard amortization formula. Residual is treated as a future lump sum payment."
        }
    ];

    // --- PHASE 2: BUDGETING & PACKAGING ---
    // Calculate the 'Ex-GST' running costs which is often hidden
    let budgetIncGst = 0;
    if (state.leaseRunningCostMethod === 'total') {
        budgetIncGst = state.leaseTotalBudget;
    } else {
        budgetIncGst = state.leaseRego + state.leaseInsurance + state.leaseMaintenance + state.leaseTyres + state.leaseElectricity;
    }

    // Assumption: Rego is GST Free, others are not. 
    // For simplicity in this display, we show the aggregate Ex-GST conversion.
    const budgetExGst = state.employerPassesGst ? (budgetIncGst / 1.1) : budgetIncGst; // Simplified view for display

    // NEW: Luxury Adjustment Logic
    const DEPRECIATION_LIMIT = 69674;
    const basePrincipal = state.carPrice - actualGstClaim;

    let luxuryChargeStep: CalculationStep | null = null;

    if (basePrincipal > DEPRECIATION_LIMIT) {
        const residualRate = rules.atoResiduals[state.leaseTerm] || 0.2813;
        const residEx = basePrincipal * residualRate;
        const excessRatio = (basePrincipal - DEPRECIATION_LIMIT) / basePrincipal;
        const lostDed = (basePrincipal - residEx) * excessRatio;
        const charge = (lostDed * 0.3) / (1 - 0.3) / state.leaseTerm;

        if (charge > 1) {
            luxuryChargeStep = {
                id: 'luxury-adj',
                label: 'Luxury Depreciation Adj.',
                formula: `(Lost Deduction × 30%) ÷ 0.7`,
                inputs: {
                    'Asset Cost': basePrincipal.toFixed(0),
                    'Limit': DEPRECIATION_LIMIT,
                    'Excess': (basePrincipal - DEPRECIATION_LIMIT).toFixed(0)
                },
                result: charge,
                unit: 'currency',
                highlight: true,
                description: "Compensates employer for lost tax deductions on the car value above the $69,674 limit."
            };
        }
    }

    const packagingSteps: CalculationStep[] = [
        {
            id: 'finance-annual',
            label: 'Annual Finance Cost',
            formula: `Monthly Payment × 12`,
            inputs: { 'Monthly': finance.monthlyPayment.toFixed(2) },
            result: finance.annualPayment,
            unit: 'currency'
        },
        {
            id: 'budget-ex-gst',
            label: 'Running Costs (Ex-GST)',
            formula: `Budget (Inc GST) ÷ 1.1`,
            inputs: { 'Budget Inc GST': budgetIncGst },
            result: budgetExGst,
            unit: 'currency',
            description: "Employer pays expenses Ex-GST. You budget for the Inc-GST amount, but only the Ex-GST amount is deducted from your package."
        }
    ];

    if (luxuryChargeStep) {
        packagingSteps.push(luxuryChargeStep);
    }

    packagingSteps.push({
        id: 'total-package',
        label: 'Total Package Cost',
        formula: `Finance + Running (Ex-GST) + Fees ${luxuryChargeStep ? '+ Luxury Adj' : ''}`,
        inputs: {
            'Finance': finance.annualPayment.toFixed(0),
            'Running': budgetExGst.toFixed(0),
            'Mgmt Fees': ((state.managementFeeMonthly * 12) + (isFeeFinanced ? 0 : (estFee / state.leaseTerm))).toFixed(0),
            ...(luxuryChargeStep ? { 'Luxury Adj': luxuryChargeStep.result.toFixed(0) } : {})
        },
        result: finance.annualPayment + budgetExGst + (state.managementFeeMonthly * 12) + (isFeeFinanced ? 0 : (estFee / state.leaseTerm)) + (luxuryChargeStep?.result || 0),
        unit: 'currency',
        highlight: true
    });

    // --- PHASE 3: FBT & ECM ---
    const fbtRate = rules.fbtStatutoryRate;
    const isEv = state.vehicleType === 'electric';
    const isExempt = isEv && state.fbtFirstUsedCheck && state.fbtLctThresholdCheck;

    // RFBA Logic
    const statValue = state.carPrice * fbtRate;
    const rfba = isExempt ? statValue * 1.8868 : 0; // Exempt EVs have RFBA, Standard cars use ECM to reduce it to 0.

    const fbtSteps: CalculationStep[] = [
        {
            id: 'stat-val',
            label: 'Statutory Value',
            formula: `Price × Stat Rate (${(fbtRate * 100).toFixed(0)}%)`,
            inputs: { 'Price': state.carPrice },
            result: statValue,
            unit: 'currency'
        },
        {
            id: 'ecm-calc',
            label: 'Employee Contribution (ECM)',
            formula: isExempt ? "Exempt (0)" : "Equals Stat Value",
            inputs: { 'Exempt?': isExempt ? 'Yes' : 'No' },
            result: year1.employeeContribution,
            unit: 'currency',
            highlight: true,
            description: "Paid post-tax to reduce FBT liability to $0."
        },
        {
            id: 'pre-tax-deduction',
            label: 'Pre-Tax Deduction',
            formula: `Total Package - ECM`,
            inputs: {
                'Package': (finance.annualPayment + budgetExGst + (state.managementFeeMonthly * 12)).toFixed(0),
                'ECM': year1.employeeContribution.toFixed(0)
            },
            result: year1.preTaxDeduction,
            unit: 'currency',
            highlight: true,
            description: "This is the amount actually removed from your Gross Salary."
        }
    ];

    // --- PHASE 4: TAX & HECS ---
    // We need to show RFBA for HECS impact
    const repaymentIncome = year1.taxableSalary + rfba; // Simplified approximation for display

    const taxSteps: CalculationStep[] = [
        {
            id: 'taxable-income',
            label: 'New Taxable Income',
            formula: `Gross Salary - Pre-Tax Deduction`,
            inputs: {
                'Gross': state.salary,
                'Deduction': year1.preTaxDeduction.toFixed(0)
            },
            result: year1.taxableSalary,
            unit: 'currency'
        },
        {
            id: 'rfba-calc',
            label: 'Reportable Fringe Benefit (RFBA)',
            formula: isExempt ? `Stat Value × 1.8868` : `Reduced to 0 via ECM`,
            inputs: {
                'Stat Value': statValue.toFixed(0),
                'Gross-up Factor': '1.8868'
            },
            result: rfba,
            unit: 'currency',
            highlight: rfba > 0, // Highlight if this is a "gotcha"
            description: "This is NOT taxed, but it is added to your income for HECS/Levy calculations."
        },
        {
            id: 'repayment-income',
            label: 'HECS Repayment Income',
            formula: `Taxable Income + RFBA`,
            inputs: {
                'Taxable': year1.taxableSalary.toFixed(0),
                'RFBA': rfba.toFixed(0)
            },
            result: repaymentIncome,
            unit: 'currency'
        },
        {
            id: 'hecs-calc',
            label: 'HECS/HELP Repayment',
            formula: `Repayment Income × Rate`,
            inputs: {
                'Income': repaymentIncome.toFixed(0),
                // We re-calculate the rate here just for display purposes to show the user "Why"
                'Approx Rate': formatFormulaValue(calculateHecs(repaymentIncome, config) / repaymentIncome, 'percent')
            },
            result: year1.leaseHecs,
            unit: 'currency'
        }
    ];

    // --- PHASE 5: EV CREDITS (If Applicable) ---
    const evSteps: CalculationStep[] = [];
    if (isEv) {
        const kwh = (state.annualDistance * state.efficiencyWhPerKm) / 1000;
        const actualCost = kwh * state.electricityCostPerKwh;
        const atoClaim = state.annualDistance * 0.042;

        evSteps.push({
            id: 'ev-cost',
            label: 'Actual Charging Cost',
            formula: `(km × Efficiency) × Cost/kWh`,
            inputs: {
                'Distance': state.annualDistance,
                'Eff': `${state.efficiencyWhPerKm} Wh/km`,
                'Rate': `$${state.electricityCostPerKwh}/kWh`
            },
            result: actualCost,
            unit: 'currency'
        });
        evSteps.push({
            id: 'ato-claim',
            label: 'ATO EV Guideline Claim',
            formula: `km × 4.2 cents`,
            inputs: { 'Distance': state.annualDistance },
            result: atoClaim,
            unit: 'currency'
        });
        evSteps.push({
            id: 'charging-delta',
            label: 'Tax-Free Profit (Charging Delta)',
            formula: `ATO Claim - Actual Cost`,
            inputs: {},
            result: atoClaim - actualCost,
            unit: 'currency',
            highlight: true,
            description: "You are reimbursed the ATO rate (Pre-tax), but only pay the actual electricity cost. The difference is tax-free income."
        });
    }

    return {
        finance: financeSteps,
        packaging: packagingSteps,
        fbt: fbtSteps,
        tax: taxSteps,
        ev: evSteps
    };
};