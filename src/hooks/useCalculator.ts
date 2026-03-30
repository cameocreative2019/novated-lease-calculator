// src/hooks/useCalculator.ts
import { useMemo } from 'react';
import { useCalculatorStore } from '../state/store';
import { calculateComparison } from '../engine/comparison';
import { calculateNovatedLease } from '../engine/lease';
import { rate } from '../engine/loan';
import { getYearConfig } from '../data';

export const useCalculator = () => {
  const state = useCalculatorStore();
  const config = getYearConfig(state.financialYearMode === 'hybrid' ? 'fy24_25' : state.financialYearMode);

  const { result: results, breakdown } = useMemo(() => {
    return calculateComparison(state, config);
  }, [
    state.salary,
    state.hecsDebt,
    state.supercalcMethod,

    state.currentCarValue,
    state.investmentRate,
    state.includeOpportunityCost,
    state.existingRego,
    state.existingInsurance,
    state.existingFuel,
    state.existingMaintenance,

    state.carPrice,
    state.dutiableValue,
    state.leaseTerm,

    state.annualDistance,
    state.efficiencyWhPerKm,
    state.efficiencyLPer100Km,
    state.electricityCostPerKwh,

    state.vehicleType,
    state.fbtFirstUsedCheck,
    state.fbtLctThresholdCheck,

    state.isDealerPurchase,
    state.employerPassesGst,
    state.leaseRate,
    state.managementFeeMonthly,
    state.establishmentFee,
    state.financeEstablishmentFee,

    state.leaseRunningCostMethod,
    state.leaseRunningCostFreq,
    state.leaseTotalBudget,
    state.leaseRego,
    state.leaseInsurance,
    state.leaseMaintenance,
    state.leaseTyres,
    state.leaseElectricity,

    state.financialYearMode,

    config
  ]);

  const calculateRateFromPayment = (quotedPayment: number): number | null => {
    // 1. Re-run structural calc to get Defaults
    const structure = calculateNovatedLease({
      price: state.carPrice,
      dutiableValue: state.dutiableValue,
      termYears: state.leaseTerm,
      salary: state.salary,

      vehicleType: state.vehicleType,
      fbtFirstUsedCheck: state.fbtFirstUsedCheck,
      fbtLctThresholdCheck: state.fbtLctThresholdCheck,

      isDealerPurchase: state.isDealerPurchase,
      employerPassesGst: state.employerPassesGst,
      establishmentFee: state.establishmentFee,
      financeEstablishmentFee: state.financeEstablishmentFee,
      annualDistance: state.annualDistance,
      efficiencyWhPerKm: state.efficiencyWhPerKm,
      efficiencyLPer100Km: state.efficiencyLPer100Km,
      electricityCostPerKwh: state.electricityCostPerKwh,
      manualBudgetIncGst: 0,
      config,
      fbtExemptOverride: undefined
    });

    // 2. Determine Principal & Residual (Pillars 1 & 2)
    // Use the manual overrides if present, otherwise use the calculated structure
    const principal = (state.quoteAmountFinanced !== null && state.quoteAmountFinanced > 0)
      ? state.quoteAmountFinanced
      : structure.amountToFinance;

    const residualExGst = (state.quoteResidual !== null && state.quoteResidual > 0)
      ? (state.quoteResidual / 1.1)
      : (structure.residualAmountIncGst / 1.1);

    // 3. Solve for Rate (Pillar 3 is the quotedPayment)
    const solvedRate = rate(
      state.leaseTerm * 12,
      -quotedPayment,
      principal,
      -residualExGst,
      0 // End of period payments
    );

    return solvedRate;
  };

  // Expose the raw structure so the UI can use the calculated values as placeholders
  const getCalculatedStructure = () => calculateNovatedLease({
    price: state.carPrice,
    dutiableValue: state.dutiableValue,
    termYears: state.leaseTerm,
    salary: state.salary,

    vehicleType: state.vehicleType,
    fbtFirstUsedCheck: state.fbtFirstUsedCheck,
    fbtLctThresholdCheck: state.fbtLctThresholdCheck,

    isDealerPurchase: state.isDealerPurchase,
    employerPassesGst: state.employerPassesGst,
    establishmentFee: state.establishmentFee,
    financeEstablishmentFee: state.financeEstablishmentFee,
    annualDistance: state.annualDistance,
    efficiencyWhPerKm: state.efficiencyWhPerKm,
    efficiencyLPer100Km: state.efficiencyLPer100Km,
    electricityCostPerKwh: state.electricityCostPerKwh,
    manualBudgetIncGst: 0,
    config,
    fbtExemptOverride: undefined
  });

  return {
    inputs: state,
    results,
    breakdown,
    config,
    calculateRateFromPayment,
    getCalculatedStructure
  };
};