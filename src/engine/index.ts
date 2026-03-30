import { FinancialYearConfig } from '../data/types';
import { calculateIncomeTax, calculateMedicare, calculateHecs } from './taxes';
import { pmt } from './loan';
import { calculateNovatedLease } from './lease';

export interface ComparisonResult {
  takeHomePay: {
    standard: number;
    lease: number;
  };
  costs: {
    loanAnnual: number;
    leaseAnnual: number;
  };
  differences: {
    taxSaved: number;
    gstSaved: number;
    netBenefit: number;
  };
}

export const calculateScenario = (
  inputs: any, // We will type this strictly in Step 3
  config: FinancialYearConfig
): ComparisonResult => {

  // 1. BASELINE (No Lease)
  const baseTax = calculateIncomeTax(inputs.salary, config);
  const baseMed = calculateMedicare(inputs.salary, config);
  const baseHecs = inputs.hasHecs
    ? calculateHecs(inputs.salary, config) // Base repayment income is just salary here
    : 0;

  const annualNetPayStandard = inputs.salary - baseTax - baseMed - baseHecs;

  // 2. LEASE CALCULATIONS
  const leaseCalc = calculateNovatedLease({
    price: inputs.carPrice,
    dutiableValue: inputs.carPrice,
    termYears: inputs.leaseTerm,
    salary: inputs.salary,

    // Mapped fields
    vehicleType: inputs.isEv ? 'electric' : 'ice',
    fbtFirstUsedCheck: true, // Assume true for new EV in this simple scenario
    fbtLctThresholdCheck: true, // Assume true for this scenario

    isDealerPurchase: true,
    employerPassesGst: true,
    establishmentFee: 0,
    financeEstablishmentFee: false,

    annualDistance: 15000,
    efficiencyWhPerKm: 160,
    efficiencyLPer100Km: 0,
    electricityCostPerKwh: 0.30,
    manualBudgetIncGst: inputs.runningCosts || 5000,
    config,
    // carCondition: 'new' // Removed as it's not in the interface
  });

  // 3. FINANCE COSTS (Lease)
  // Calculate the monthly lease payment
  const leaseRate = inputs.leaseRate || 9.5;
  const leaseMonthlyPmt = pmt(
    leaseRate,
    inputs.leaseTerm * 12,
    -leaseCalc.amountToFinance,
    // FIX: Divide by 1.1 to use the GST Exclusive residual for finance calculations
    leaseCalc.residualAmountIncGst / 1.1,
    0
  );

  const annualLeaseFinance = leaseMonthlyPmt * 12;

  // 4. PACKAGING (Deductions)
  // Total Deduction = Finance + Running Costs (Budget)
  // The Employee Contribution (ECM) is part of this budget but paid POST-TAX.

  const totalPackageCost = annualLeaseFinance + leaseCalc.budgetExGst;

  // Pre-Tax Deduction = Total Package - ECM
  // We pay the ECM out of post-tax dollars, the rest comes out of pre-tax.
  const preTaxDeduction = totalPackageCost - leaseCalc.employeeContributionAnnual;

  // 5. NEW TAXABLE INCOME
  const taxableSalaryLease = inputs.salary - preTaxDeduction;

  // 6. NEW TAXES
  const leaseTax = calculateIncomeTax(taxableSalaryLease, config);
  const leaseMed = calculateMedicare(taxableSalaryLease, config);

  // HECS is tricky. It is based on Repayment Income.
  // Repayment Income = Taxable Income + RFBA + Net Rental Losses + ...
  // For EV: Taxable is lower, but RFBA is high.
  // For ICE: Taxable is lower, RFBA is 0 (due to ECM).
  // Note: ECM reduces the taxable value for FBT, but does NOT increase repayment income for HECS.
  const repaymentIncomeLease = taxableSalaryLease + leaseCalc.rfbaAnnual;

  const leaseHecs = inputs.hasHecs
    ? calculateHecs(repaymentIncomeLease, config)
    : 0;

  const annualNetPayLease =
    inputs.salary
    - preTaxDeduction // Taken out before tax
    - leaseTax
    - leaseMed
    - leaseHecs
    - leaseCalc.employeeContributionAnnual; // Taken out after tax

  return {
    takeHomePay: {
      standard: annualNetPayStandard,
      lease: annualNetPayLease
    },
    costs: {
      loanAnnual: 0, // Placeholder
      leaseAnnual: totalPackageCost
    },
    differences: {
      taxSaved: (baseTax + baseMed) - (leaseTax + leaseMed), // Excludes HECS in pure "Tax" savings usually, but can include.
      gstSaved: 0,
      netBenefit: annualNetPayLease - annualNetPayStandard // Simplified view
    }
  };
};