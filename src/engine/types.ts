// src/data/types.ts

export type FinancialYearMode = 'fy24_25' | 'fy25_26' | 'hybrid';

export interface TaxBracket {
  limit: number; // Upper limit of the bracket
  rate: number;  // Tax rate (e.g., 0.30 for 30%)
  base: number;  // Accumulated tax from previous brackets
}

export interface HecsBracket {
  limit: number; // Lower limit of the repayment threshold
  rate: number;  // Repayment rate (e.g., 0.01 for 1%)
}

// Supports both the old "Slab" system and the new "Marginal" system
export interface HecsConfig {
  method: 'slab' | 'marginal';

  // Used for 'slab' method (FY24/25)
  brackets?: HecsBracket[];

  // Used for 'marginal' method (FY25/26 Universities Accord)
  marginal?: {
    threshold: number;          // e.g. 67,000
    reversionThreshold: number; // e.g. 179,286 (Point where it reverts to 10% of total)
    reversionRate: number;      // e.g. 0.10
    rates: Array<{
      limit: number; // Upper limit of marginal band
      rate: number;  // Marginal rate for this band
      base: number;  // Base payable for this band
    }>;
  };
}

export interface SuperConfig {
  rate: number;           // e.g. 0.115 or 0.12
  quarterlyCap: number;   // Maximum Contribution Base (Quarterly)
}

export interface NovatedRules {
  lctThresholdEv: number;         // For Fuel Efficient Vehicles
  lctThresholdIce: number;        // For Other Vehicles
  lctEfficiencyCutoff: number;    // 7.0 (FY24) vs 3.5 (FY25) - Determines which threshold applies

  luxuryDepreciationLimit: number;
  maxGstClaim: number;

  fbtStatutoryRate: number;
  fbtEvExempt: boolean;           // BEV (Battery EV) Exempt?
  fbtPhevExempt: boolean;         // PHEV Exempt?

  atoResiduals: Record<number, number>;
}

export interface FinancialYearConfig {
  meta: {
    id: string;              // e.g., "fy24_25"
    label: string;           // e.g., "2024-25 Financial Year"
    effectiveDate: string;   // e.g., "2024-07-01"
    atoLink: string;
  };
  tax: {
    brackets: TaxBracket[];
    medicareRate: number;
  };
  hecs: HecsConfig;
  super: SuperConfig; // NEW: Single Source of Truth for Super
  novated: NovatedRules;
}

export interface ScenarioResult {
  label: string;
  weeklyCost: number;
  totalCost: number;
  breakdown: {
    runningTotal: number;
    financeTotal: number;
    interestTotal: number;
    feesTotal: number;
    principalTotal: number;
    residualOrBalloon: number;
    assetValueAtEnd: number;
    tradeInImpact: number;
    taxImpact: number;
    chargingDelta: number;
  };
}

export interface ComparisonResult {
  termYears: number;
  income: {
    gross: number;
    netStandard: number;
  };
  scenarios: {
    keep: ScenarioResult;
    cash: ScenarioResult;
    loan: ScenarioResult;
    lease: ScenarioResult;
  };
  recommendation: 'keep' | 'lease' | 'loan' | 'cash';
}

// --- CALCULATION BREAKDOWN TYPES (for transparency page) ---

export interface TaxBracketStep {
  bracketNumber: number;
  rangeStart: number;
  rangeEnd: number;
  rate: number;
  taxableInBracket: number;
  taxInBracket: number;
}

export interface IncomeTaxBreakdown {
  grossIncome: number;
  brackets: TaxBracketStep[];
  totalTax: number;
}

export interface MedicareBreakdown {
  grossIncome: number;
  medicareRate: number;
  medicareLevy: number;
}

export interface HecsBreakdown {
  repaymentIncome: number;
  method: 'slab' | 'marginal';
  threshold: number;
  applicableRate: number;
  repaymentAmount: number;
}

export interface YearlyComparison {
  year: number;
  configId: string;
  baseTax: number;
  baseMedicare: number;
  baseHecs: number;
  baseNetPay: number;
  leaseTax: number;
  leaseMedicare: number;
  leaseHecs: number;
  leaseNetPay: number;
  preTaxDeduction: number;
  taxableSalary: number;
  rfba: number;
  employeeContribution: number;
  taxSaved: number;
}

export interface CalculationBreakdown {
  inputs: {
    salary: number;
    carPrice: number;
    leaseTerm: number;
    leaseRate: number;
    vehicleType: 'electric' | 'hybrid' | 'ice';
    hasHecs: boolean;
    financialYear: string;
  };
  finance: {
    amountFinanced: number;
    residual: number;
    monthlyPayment: number;
    annualPayment: number;
    totalPayments: number;
    totalInterest: number;
  };
  yearByYear: YearlyComparison[];
  totals: {
    totalBaseNetPay: number;
    totalLeaseNetPay: number;
    totalTaxSaved: number;
    totalGstSaved: number;
    totalChargingDelta: number;
    outOfPocket: number;
    residual: number;
    estimatedCarValueAtEnd: number;
    potentialEquity: number;
    trueNetCost: number;
  };
}

export interface ComparisonResultWithBreakdown {
  result: ComparisonResult;
  breakdown: CalculationBreakdown;
}