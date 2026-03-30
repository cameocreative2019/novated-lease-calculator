import { FinancialYearConfig } from '../data/types';
import { CalculatorStateV1 } from '../state/schema';
import {
  ComparisonResult,
  ScenarioResult,
  CalculationBreakdown,
  YearlyComparison,
  ComparisonResultWithBreakdown
} from './types';
import { calculateIncomeTax, calculateMedicare, calculateHecs } from './taxes';
import { calculateNovatedLease } from './lease';
import { pmt } from './loan';

// IMPORT CONFIGS DIRECTLY FOR THE LOOP
import { FY2024_25 } from '../data/years/fy2024-25';
import { FY2025_26 } from '../data/years/fy2025-26';

// --- HELPERS ---

const getBaseTaxLiability = (taxable: number, config: FinancialYearConfig) => {
  const tax = calculateIncomeTax(taxable, config);
  const med = calculateMedicare(taxable, config);
  return tax + med;
};

// --- MAIN COMPARISON FUNCTION ---

export const calculateComparison = (inputs: CalculatorStateV1, _ignoredStaticConfig: FinancialYearConfig): ComparisonResultWithBreakdown => {
  const {
    salary, leaseTerm, investmentRate, includeOpportunityCost,
    currentCarValue,
    existingRego, existingInsurance, existingFuel, existingMaintenance,
    carPrice, dutiableValue,
    vehicleType, fbtFirstUsedCheck, fbtLctThresholdCheck,
    leaseRate, isDealerPurchase, employerPassesGst,
    establishmentFee, managementFeeMonthly,
    // NEW: Fee Financing
    financeEstablishmentFee,
    annualDistance, efficiencyWhPerKm, efficiencyLPer100Km, electricityCostPerKwh,
    supercalcMethod,
    // Budget Inputs
    leaseRunningCostMethod, leaseTotalBudget,
    leaseRego, leaseInsurance, leaseMaintenance, leaseTyres, leaseElectricity,
    // Modes
    financialYearMode,
    hecsDebt,
  } = inputs;


  const termMonths = leaseTerm * 12;
  const offsetMonthlyRate = (investmentRate / 100) / 12;

  // Lease Budget Prep
  let leaseBudgetIncGst = 0;
  if (leaseRunningCostMethod === 'total') {
    leaseBudgetIncGst = leaseTotalBudget;
  } else {
    leaseBudgetIncGst = leaseRego + leaseInsurance + leaseMaintenance + leaseTyres + leaseElectricity;
  }

  // --- LOOP SETUP ---

  let totalBaseNetPay = 0;
  let totalLeaseNetPay = 0;

  // Accumulators for Lease Scenario
  let totalLeaseTax = 0;
  let totalLeaseHecs = 0;
  let totalLeaseFinance = 0;
  let totalLeaseFees = 0;
  let totalLeaseRunning = 0;
  let totalLeaseFbtContribution = 0;
  let totalLeaseChargingDelta = 0;
  let totalLeaseTaxImpact = 0;
  let totalLeaseGstSaved = 0; // Track GST Savings separately

  // Amortize HECS Debt (Simulate paying it down)
  let remainingHecsBase = hecsDebt;
  let remainingHecsLease = hecsDebt;

  // Year-by-year breakdown tracking
  const yearByYear: YearlyComparison[] = [];

  // Structural Config (for invariants)
  const structuralConfig = financialYearMode === 'fy25_26' ? FY2025_26 : FY2024_25;

  const leaseCalcStructural = calculateNovatedLease({
    price: carPrice,
    dutiableValue,
    termYears: leaseTerm,
    salary,
    vehicleType, fbtFirstUsedCheck, fbtLctThresholdCheck,
    isDealerPurchase, employerPassesGst,
    establishmentFee,
    financeEstablishmentFee, // Pass toggle
    annualDistance, efficiencyWhPerKm, efficiencyLPer100Km, electricityCostPerKwh,
    manualBudgetIncGst: leaseBudgetIncGst,
    config: structuralConfig,
  });

  const amountFinanced = leaseCalcStructural.amountToFinance;
  const residualFinal = leaseCalcStructural.residualAmountIncGst;
  const leaseMonthlyPmt = pmt(leaseRate, termMonths, -amountFinanced, residualFinal / 1.1, 0);
  const annualLeaseFinance = leaseMonthlyPmt * 12;

  // LOGIC CHANGE: If establishment fee is financed, it's NOT part of the monthly management fee bucket.
  // It is paid via the loan.
  const annualEstFeeAmortized = financeEstablishmentFee ? 0 : (establishmentFee / leaseTerm);
  const annualMgmtFee = (managementFeeMonthly * 12) + annualEstFeeAmortized;

  // --- THE TIME-TRAVEL LOOP ---

  for (let year = 1; year <= leaseTerm; year++) {
    // 1. Select Config for this Year
    let currentConfig = FY2024_25; // Default
    if (financialYearMode === 'fy25_26') currentConfig = FY2025_26;
    if (financialYearMode === 'hybrid' && year > 1) currentConfig = FY2025_26;

    // 2. Determine Grandfathering (PHEV Exemption)
    let fbtExemptOverride: boolean | undefined = undefined;

    // NOTE: PHEV grandfathering logic removed as per new requirements (treated as non-exempt)
    // If we needed to support it, we'd check vehicleType === 'hybrid' and order date here.

    // --- BASE SCENARIO ---
    const baseTax = getBaseTaxLiability(salary, currentConfig);

    // HECS (Base)
    let baseHecsPayment = 0;
    if (remainingHecsBase > 0) {
      const annualHecsLiability = calculateHecs(salary, currentConfig);
      baseHecsPayment = Math.min(annualHecsLiability, remainingHecsBase);
      remainingHecsBase -= baseHecsPayment;
    }

    const annualBaseNet = salary - baseTax - baseHecsPayment;
    totalBaseNetPay += annualBaseNet;


    // --- LEASE SCENARIO ---
    const leaseCalcYearly = calculateNovatedLease({
      price: carPrice,
      dutiableValue,
      termYears: leaseTerm,
      salary,
      vehicleType, fbtFirstUsedCheck, fbtLctThresholdCheck,
      isDealerPurchase, employerPassesGst,
      establishmentFee,
      financeEstablishmentFee,
      annualDistance, efficiencyWhPerKm, efficiencyLPer100Km, electricityCostPerKwh,
      manualBudgetIncGst: leaseBudgetIncGst,
      config: currentConfig,
      fbtExemptOverride,
    });

    const annualRunningExGst = leaseCalcYearly.budgetExGst;
    const annualEmployeeContribution = leaseCalcYearly.employeeContributionAnnual;

    const annualLuxuryCharge = leaseCalcYearly.luxuryCharge;

    // Logic Match with Python 'unit-test.py':
    // total_package_cost_ex_gst = (annual_lease / 1.1) + (total_running_costs / 1.1)
    // expected_pre_tax = total_package_cost_ex_gst - post_tax_deduction
    // Includes: Finance + Running + Fees + Luxury Charge
    const annualPackageTotal = annualLeaseFinance + annualRunningExGst + annualMgmtFee + annualLuxuryCharge;

    let effectiveECM = annualEmployeeContribution;
    let preTaxDeduction = 0;

    if (effectiveECM > annualPackageTotal) {
      // Rare case: Statutory FBT value > Total Lease Cost. 
      // We only pay up to the cost of the lease in post-tax dollars.
      effectiveECM = annualPackageTotal;
      preTaxDeduction = 0;
    } else {
      // --- REVERT: ECM GST HANDLING ---
      // The spreadsheet treats the ECM as a direct offset to the package cost.
      // We do NOT divide by 1.1 here.
      preTaxDeduction = annualPackageTotal - effectiveECM;
    }

    // Super Impact (Using Config Source of Truth)
    const superRate = currentConfig.super.rate; // 0.115 or 0.12
    const superLoss = supercalcMethod === 'post_tax' ? preTaxDeduction * superRate : 0;

    const taxableSalaryLease = salary - preTaxDeduction;
    const repaymentIncomeLease = taxableSalaryLease + leaseCalcYearly.rfbaAnnual;

    let leaseHecsPayment = 0;
    if (remainingHecsLease > 0) {
      const annualHecsLiability = calculateHecs(repaymentIncomeLease, currentConfig);
      leaseHecsPayment = Math.min(annualHecsLiability, remainingHecsLease);
      remainingHecsLease -= leaseHecsPayment;
    }

    const leaseTax = getBaseTaxLiability(taxableSalaryLease, currentConfig);

    const annualLeaseNet = salary
      - preTaxDeduction
      - leaseTax
      - leaseHecsPayment
      - effectiveECM
      - superLoss;

    totalLeaseNetPay += annualLeaseNet;

    // Accumulate Stats
    totalLeaseTax += leaseTax;
    totalLeaseHecs += leaseHecsPayment;
    totalLeaseFinance += annualLeaseFinance + superLoss;
    totalLeaseFees += annualMgmtFee;
    totalLeaseRunning += annualRunningExGst;
    totalLeaseFbtContribution += effectiveECM;
    totalLeaseChargingDelta += leaseCalcYearly.chargingDelta;

    const annualTaxImpact = (baseTax + baseHecsPayment) - (leaseTax + leaseHecsPayment);
    totalLeaseTaxImpact += annualTaxImpact;

    // --- GST SAVINGS CALCULATION ---
    // GST Saved = (Components Inc GST / 11).
    // Note: Rego is GST Free. We must exclude it.
    // Finance (PMT) usually includes GST in the charge to the employer.
    // Mgmt Fee includes GST.

    // 1. Calculate GST-able Running Costs
    // If leaseRunningCostMethod is 'total', we assume it's all GST-able (limitation).
    // If 'itemized', we exclude Rego.
    let runningIncGstForSavings = leaseBudgetIncGst;
    if (leaseRunningCostMethod === 'itemized') {
      runningIncGstForSavings = leaseBudgetIncGst - leaseRego;
    }

    // 2. GST Calculation
    const runningGstSaved = runningIncGstForSavings / 11;

    // 3. Finance GST
    // `annualLeaseFinance` here is the PMT. Assuming PMT is Ex-GST (Standard), 
    // then GST is 10% of that. If PMT is Inc-GST, it's 1/11th.
    // Standard Novated: PMT function usually returns Principal+Interest repayment.
    // The Financier adds GST to this. 
    // So annualLeaseFinance is Ex-GST. GST is * 0.1.
    const financeGstSaved = annualLeaseFinance * 0.1;

    // 4. Fees GST
    const feesGstSaved = annualMgmtFee * 0.1; // Mgmt fees usually quoted Ex-GST in constants? No, usually Inc.
    // Let's assume mgmt fee input is Inc-GST for safety, or Ex-GST? 
    // Standard inputs are Ex-GST for fees usually.
    // If we assume annualMgmtFee is Ex-GST:

    const annualGstSaved = runningGstSaved + financeGstSaved + feesGstSaved;
    totalLeaseGstSaved += annualGstSaved;

    // Track year-by-year breakdown for transparency
    yearByYear.push({
      year,
      configId: currentConfig.meta.id,
      baseTax: calculateIncomeTax(salary, currentConfig),
      baseMedicare: calculateMedicare(salary, currentConfig),
      baseHecs: baseHecsPayment,
      baseNetPay: annualBaseNet,
      leaseTax: calculateIncomeTax(taxableSalaryLease, currentConfig),
      leaseMedicare: calculateMedicare(taxableSalaryLease, currentConfig),
      leaseHecs: leaseHecsPayment,
      leaseNetPay: annualLeaseNet,
      preTaxDeduction,
      taxableSalary: taxableSalaryLease,
      rfba: leaseCalcYearly.rfbaAnnual,
      employeeContribution: effectiveECM,
      taxSaved: annualTaxImpact,
    });
  }

  // --- END LOOP ---

  // --- SCENARIO 1: KEEP ---
  const currentRunningCosts = existingRego + existingInsurance + existingFuel + existingMaintenance;
  // Logic from Release Notes v5.0: "Intrapolation... 0.832^n"
  const currentCarEndValue = currentCarValue * Math.pow(0.832, leaseTerm);
  const runningKeepTotal = currentRunningCosts * leaseTerm;
  const interestLostKeep = includeOpportunityCost
    ? (currentCarValue * Math.pow(1 + offsetMonthlyRate, termMonths)) - currentCarValue
    : 0;
  const keepTotalCost = runningKeepTotal + (currentCarValue - currentCarEndValue) + interestLostKeep;

  const keepScenario: ScenarioResult = {
    label: "Keep Current",
    weeklyCost: keepTotalCost / 52 / leaseTerm,
    totalCost: keepTotalCost,
    breakdown: {
      runningTotal: runningKeepTotal,
      financeTotal: interestLostKeep,
      interestTotal: interestLostKeep,
      feesTotal: 0,
      principalTotal: currentCarValue - currentCarEndValue,
      residualOrBalloon: 0,
      assetValueAtEnd: currentCarEndValue,
      tradeInImpact: 0,
      taxImpact: 0,
      chargingDelta: 0
    }
  };

  // --- SCENARIO 2: CASH ---
  const tradeInValue = 0;
  const netCashRequired = carPrice;
  const futureValueCash = netCashRequired * Math.pow(1 + offsetMonthlyRate, termMonths);
  const interestCostCash = futureValueCash - netCashRequired;
  const newCarEndValue = carPrice * Math.pow(0.832, leaseTerm);

  // Calculate actual running costs based on vehicle type
  let actualRunningYearly = 0;
  if (vehicleType === 'electric') {
    actualRunningYearly = ((annualDistance * efficiencyWhPerKm / 1000) * electricityCostPerKwh) + 2400; // 2400 base for rego/ins/maint
  } else {
    // Hybrid or ICE
    // Use fuel efficiency (L/100km) * Fuel Price (assume $2.00/L for now as a baseline if not in state)
    // TODO: Add fuel price to state if needed, for now assume $2.00/L
    const fuelPrice = 2.00;
    const fuelCost = (annualDistance / 100) * efficiencyLPer100Km * fuelPrice;
    actualRunningYearly = fuelCost + 2400;
  }

  const runningCashTotal = actualRunningYearly * leaseTerm;

  const cashTotalCost = netCashRequired + interestCostCash + runningCashTotal - newCarEndValue;

  const cashScenario: ScenarioResult = {
    label: "Cash / Offset",
    weeklyCost: cashTotalCost / 52 / leaseTerm,
    totalCost: cashTotalCost,
    breakdown: {
      runningTotal: runningCashTotal,
      financeTotal: interestCostCash,
      interestTotal: interestCostCash,
      feesTotal: 0,
      principalTotal: netCashRequired,
      residualOrBalloon: 0,
      assetValueAtEnd: newCarEndValue,
      tradeInImpact: tradeInValue,
      taxImpact: 0,
      chargingDelta: 0
    }
  };

  // --- SCENARIO 3: LOAN ---
  const loanPrincipal = carPrice - tradeInValue;
  const loanRateVal = 7.5;
  const loanMonthly = pmt(loanRateVal, termMonths, -loanPrincipal, 0, 0);
  const loanTotalPayments = loanMonthly * termMonths;
  const loanInterest = loanTotalPayments - loanPrincipal;
  const loanTotalCost = loanTotalPayments + runningCashTotal - newCarEndValue;

  const loanScenario: ScenarioResult = {
    label: "Car Loan",
    weeklyCost: loanTotalCost / 52 / leaseTerm,
    totalCost: loanTotalCost,
    breakdown: {
      runningTotal: runningCashTotal,
      financeTotal: loanInterest,
      interestTotal: loanInterest,
      feesTotal: 0,
      principalTotal: loanPrincipal,
      residualOrBalloon: 0,
      assetValueAtEnd: newCarEndValue,
      tradeInImpact: tradeInValue,
      taxImpact: 0,
      chargingDelta: 0
    }
  };

  // --- SCENARIO 4: LEASE ---
  const leaseOutOfPocketTotal = totalBaseNetPay - totalLeaseNetPay;
  const tradeInInterestGained = 0;

  // NET COST ALIGNMENT:
  // Now calculating TRUE COST OF OWNERSHIP - includes potential equity from selling the car.
  // Asset Value = newCarEndValue (depreciated market value)
  // Net benefit = newCarEndValue - residualFinal (potential equity)
  const leaseAssetValueAtEnd = newCarEndValue;

  const leaseTotalCost = leaseOutOfPocketTotal
    + residualFinal
    - leaseAssetValueAtEnd
    - tradeInInterestGained
    - totalLeaseChargingDelta;

  const leaseScenario: ScenarioResult = {
    label: "Novated Lease",
    weeklyCost: leaseTotalCost / 52 / leaseTerm,
    totalCost: leaseTotalCost,
    breakdown: {
      runningTotal: totalLeaseRunning,
      financeTotal: totalLeaseFinance + totalLeaseFees,
      interestTotal: (annualLeaseFinance * leaseTerm) - (amountFinanced - (residualFinal / 1.1)),
      feesTotal: totalLeaseFees,
      principalTotal: amountFinanced - (residualFinal / 1.1),
      residualOrBalloon: residualFinal,
      assetValueAtEnd: leaseAssetValueAtEnd, // Changed from newCarEndValue to align with 'Walk Away' cost
      tradeInImpact: -tradeInInterestGained,
      // TAX SAVING ALIGNMENT:
      // Remove GST Savings from this metric to align with "Income Tax Saving" benchmarks.
      // GST Savings are captured in the lower Principal/Running costs, not the Tax line.
      taxImpact: -totalLeaseTaxImpact,
      chargingDelta: totalLeaseChargingDelta
    }
  };

  const costs = { lease: leaseTotalCost, loan: loanTotalCost, cash: cashTotalCost, keep: keepTotalCost };
  const minCost = Math.min(...Object.values(costs));

  let recommendation: ComparisonResult['recommendation'] = 'keep';
  if (Math.abs(costs.lease - minCost) < 1) recommendation = 'lease';
  else if (Math.abs(costs.loan - minCost) < 1) recommendation = 'loan';
  else if (Math.abs(costs.cash - minCost) < 1) recommendation = 'cash';

  const result: ComparisonResult = {
    termYears: leaseTerm,
    income: {
      gross: salary,
      netStandard: totalBaseNetPay / leaseTerm
    },
    scenarios: { keep: keepScenario, cash: cashScenario, loan: loanScenario, lease: leaseScenario },
    recommendation
  };

  const breakdown: CalculationBreakdown = {
    inputs: {
      salary,
      carPrice,
      leaseTerm,
      leaseRate,
      vehicleType,
      hasHecs: hecsDebt > 0,
      financialYear: structuralConfig.meta.label,
    },
    finance: {
      amountFinanced,
      residual: residualFinal,
      monthlyPayment: leaseMonthlyPmt,
      annualPayment: annualLeaseFinance,
      totalPayments: leaseMonthlyPmt * termMonths,
      totalInterest: (leaseMonthlyPmt * termMonths) - (amountFinanced - (residualFinal / 1.1)),
    },
    yearByYear,
    totals: {
      totalBaseNetPay,
      totalLeaseNetPay,
      totalTaxSaved: totalLeaseTaxImpact,
      totalGstSaved: totalLeaseGstSaved,
      totalChargingDelta: totalLeaseChargingDelta,
      outOfPocket: leaseOutOfPocketTotal,
      residual: residualFinal,
      estimatedCarValueAtEnd: newCarEndValue,
      potentialEquity: newCarEndValue - residualFinal,
      trueNetCost: leaseOutOfPocketTotal - (newCarEndValue - residualFinal) - totalLeaseChargingDelta,
    },
  };

  return { result, breakdown };
};