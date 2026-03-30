import { FinancialYearConfig } from '../data/types';

// ATO Car Limit for Depreciation (Income Tax)
// This is distinct from the LCT Threshold.
// FY2024-25: $69,674
// FY2025-26: $69,674
const DEPRECIATION_LIMIT = 69674;
const CORPORATE_TAX_RATE = 0.30;

export interface LeaseCalculationParams {
  price: number;
  dutiableValue: number;
  termYears: number;
  salary: number;

  vehicleType: 'electric' | 'hybrid' | 'ice';
  fbtFirstUsedCheck: boolean;
  fbtLctThresholdCheck: boolean;

  isDealerPurchase: boolean;
  employerPassesGst: boolean;
  establishmentFee: number;
  financeEstablishmentFee: boolean;
  // Usage Stats
  annualDistance: number;
  efficiencyWhPerKm: number;
  efficiencyLPer100Km: number;
  electricityCostPerKwh: number;

  // Manual Budget from UI
  manualBudgetIncGst: number;
  config: FinancialYearConfig;

  fbtExemptOverride?: boolean;
}

export interface LeaseCalculationResult {
  leasePrincipal: number;
  residualAmountIncGst: number;
  amountToFinance: number;
  employeeContributionAnnual: number;
  rfbaAnnual: number;
  budgetExGst: number;
  chargingDelta: number;
  luxuryCharge: number; // NEW
  debug: { isExempt: boolean; vehicleType: string };
}

export const calculateNovatedLease = (params: LeaseCalculationParams): LeaseCalculationResult => {
  const {
    price, dutiableValue: _dutiableValue, termYears,
    vehicleType, fbtFirstUsedCheck, fbtLctThresholdCheck,
    isDealerPurchase, employerPassesGst,
    establishmentFee, financeEstablishmentFee,
    annualDistance, efficiencyWhPerKm, efficiencyLPer100Km: _efficiencyLPer100Km, electricityCostPerKwh,
    manualBudgetIncGst,
    config,
    fbtExemptOverride
  } = params;

  const rules = config.novated;
  const isEv = vehicleType === 'electric';

  // 1. GST Credits on Purchase
  const gstOnCar = price / 11;
  const maxClaim = rules.maxGstClaim;
  const actualGstClaim = isDealerPurchase ? Math.min(gstOnCar, maxClaim) : 0;

  // 2. Lease Principal
  // The "Asset Cost" for depreciation purposes is Price - ITC (GST Claim).
  const basePrincipal = price - actualGstClaim;

  // If employer passes GST, we finance the Ex-GST amount. If not, we finance full price (but employer still likely claims GST? No, typically employer passes it).
  // Standard logic: Finance Amount = Price - Input Tax Credit.
  const principalForFinance = employerPassesGst ? basePrincipal : price;

  // NEW: Add financed fee to the principal if checked
  const feeToAdd = financeEstablishmentFee ? establishmentFee : 0;
  const leasePrincipal = principalForFinance + feeToAdd;

  // 3. Residual Value
  // ATO percentages apply to the cost of the vehicle (Base Principal).
  const residualRate = rules.atoResiduals[termYears] || 0.2813;
  const residualAmountExGst = basePrincipal * residualRate;
  const residualAmountIncGst = residualAmountExGst * 1.1;

  // 4. FBT EXEMPTION LOGIC
  let isExempt = false;
  if (vehicleType === 'electric') {
    isExempt = fbtFirstUsedCheck && fbtLctThresholdCheck;
  } else if (vehicleType === 'hybrid') {
    isExempt = false;
  }

  if (fbtExemptOverride !== undefined) {
    isExempt = fbtExemptOverride;
  }

  // 5. FBT LIABILITY CALCULATION
  const fbtBaseValue = price;
  const statValue = fbtBaseValue * rules.fbtStatutoryRate;
  let employeeContribution = 0;
  let rfba = 0;

  if (isExempt) {
    employeeContribution = 0;
    rfba = statValue * 1.8868;
  } else {
    employeeContribution = statValue;
    rfba = 0;
  }

  // 6. Budgeting & Running Costs
  const budgetTotalIncGst = manualBudgetIncGst;
  const budgetExGst = employerPassesGst
    ? (budgetTotalIncGst / 1.1)
    : budgetTotalIncGst;

  // 7. LUXURY CAR DEPRECIATION ADJUSTMENT (The "Final Gap")
  // Formula: (PrincipalRepayment * ExcessRatio) * TaxGrossUp / Term
  let luxuryCharge = 0;
  
  // Logic: If the Asset Cost (Base Principal) exceeds the Depreciation Limit
  if (basePrincipal > DEPRECIATION_LIMIT) {
    // The portion of the car that is "Excess"
    const excessRatio = (basePrincipal - DEPRECIATION_LIMIT) / basePrincipal;
    
    // The amount of Principal being repaid over the term (Cost - Residual)
    const principalRepayment = basePrincipal - residualAmountExGst;

    // The amount of that repayment that is NOT deductible
    const lostDeductionTotal = principalRepayment * excessRatio;

    // The Employer pays 30% tax on that lost deduction.
    // They pass this cost to the employee.
    // We gross it up because the salary sacrifice to pay it is also taxable? 
    // Standard formula: TaxImpact / (1 - TaxRate)
    const taxImpactTotal = lostDeductionTotal * CORPORATE_TAX_RATE;
    const grossedUpChargeTotal = taxImpactTotal / (1 - CORPORATE_TAX_RATE);

    luxuryCharge = grossedUpChargeTotal / termYears;
  }

  // 8. The "Charging Delta" (Only for EVs)
  let chargingDelta = 0;
  if (isEv) {
    const kWhNeeded = (annualDistance * efficiencyWhPerKm) / 1000;
    const actualElectricityCost = kWhNeeded * electricityCostPerKwh;
    const atoElectricityClaim = annualDistance * 0.042;
    chargingDelta = atoElectricityClaim - actualElectricityCost;
  }

  return {
    leasePrincipal,
    residualAmountIncGst,
    amountToFinance: leasePrincipal,
    employeeContributionAnnual: employeeContribution,
    rfbaAnnual: rfba,
    budgetExGst,
    chargingDelta,
    luxuryCharge,
    debug: { isExempt, vehicleType }
  };
};