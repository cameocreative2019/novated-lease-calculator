// src/state/schema.ts
export const CURRENT_VERSION = 17; // Increment version

export interface CalculatorStateV1 {
  version: 17;
  // --- Personal Details ---
  salary: number;
  hecsDebt: number;
  supercalcMethod: 'pre_tax' | 'post_tax';

  // --- Current Vehicle ---
  currentCarValue: number;
  existingRego: number;
  existingInsurance: number;
  existingFuel: number;
  existingMaintenance: number;

  // --- Investment Rate ---
  investmentRate: number;
  includeOpportunityCost: boolean;

  // --- Target Vehicle ---
  vehicleType: 'electric' | 'hybrid' | 'ice'; // NEW
  fbtFirstUsedCheck: boolean; // NEW: "First used after July 1st 2022"
  fbtLctThresholdCheck: boolean; // NEW: "Original RRP under $91,387"

  // Deprecated but kept for migration safety if needed, or remove if confident
  // carCondition: 'new' | 'used' | 'demo'; // REMOVED
  // produceMonthYear?: string; // REMOVED
  // originalPrice?: number;    // REMOVED

  carPrice: number;
  // Current Purchase Price (financed amount)
  dutiableValue: number;
  leaseTerm: number;

  // --- Usage & Efficiency ---
  annualDistance: number;
  efficiencyWhPerKm: number; // For EV
  efficiencyLPer100Km: number; // NEW: For Hybrid/ICE
  electricityCostPerKwh: number;

  // --- Novated Lease Specifics ---
  // isEv: boolean; // REMOVED (use vehicleType)
  // isPhev: boolean; // REMOVED
  leaseRate: number;
  managementFeeMonthly: number;
  establishmentFee: number;
  financeEstablishmentFee: boolean;
  isDealerPurchase: boolean;
  employerPassesGst: boolean;

  // --- Financial Settings ---
  financialYearMode: 'fy24_25' | 'fy25_26' | 'hybrid';

  // --- LEASE BUDGET ---
  leaseRunningCostMethod: 'total' | 'itemized';
  leaseRunningCostFreq: 'annual' | 'monthly';
  leaseTotalBudget: number;
  // Always stored as ANNUAL

  // Itemized (Always stored as ANNUAL)
  leaseRego: number;
  leaseInsurance: number;
  leaseMaintenance: number;
  leaseTyres: number;
  leaseElectricity: number;

  // --- UI State ---
  displayFreq: 52 | 26 | 12 | 1;
  showCash: boolean;
  showKeepCurrent: boolean;
  activeInputSection: string | null;
  sankeyTab: 'lease' | 'loan';

  // --- Calculation Mode ---
  financeCalcMode: 'rate' | 'payment';
  quotedPayment: number;

  // --- NEW: Three Pillar Override Values ---
  quoteAmountFinanced: number | null; // Override calculated Principal
  quoteResidual: number | null;       // Override calculated Residual
}

export const DEFAULT_STATE: CalculatorStateV1 = {
  version: 17,
  salary: 80000,
  hecsDebt: 0,
  supercalcMethod: 'pre_tax',

  currentCarValue: 15000,
  existingRego: 900,
  existingInsurance: 1000,
  existingFuel: 1500,
  existingMaintenance: 600,

  investmentRate: 6.1,
  includeOpportunityCost: true,

  vehicleType: 'electric',
  fbtFirstUsedCheck: true,
  fbtLctThresholdCheck: true,

  carPrice: 36000,
  dutiableValue: 36000,
  leaseTerm: 5,

  annualDistance: 15000,
  efficiencyWhPerKm: 160,
  efficiencyLPer100Km: 8.5, // Default for ICE
  electricityCostPerKwh: 0.08,

  leaseRate: 7.8,
  managementFeeMonthly: 20,
  establishmentFee: 400,
  financeEstablishmentFee: true,
  isDealerPurchase: true,
  employerPassesGst: true,

  financialYearMode: 'hybrid',

  leaseRunningCostMethod: 'total',
  leaseRunningCostFreq: 'annual',
  leaseTotalBudget: 4000,

  leaseRego: 900,
  leaseInsurance: 1200,
  leaseMaintenance: 400,
  leaseTyres: 400,
  leaseElectricity: 1000,

  displayFreq: 52,
  showCash: false,
  showKeepCurrent: false,
  activeInputSection: 'tax',
  sankeyTab: 'lease',

  financeCalcMode: 'rate',
  quotedPayment: 0,

  // NEW Defaults
  quoteAmountFinanced: null,
  quoteResidual: null,
};