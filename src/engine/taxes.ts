// src/engine/taxes.ts
import { FinancialYearConfig } from '../data/types';

// --- TAX CALCULATION FUNCTIONS ---

export const calculateIncomeTax = (grossIncome: number, config: FinancialYearConfig): number => {
  const { brackets } = config.tax;
  let tax = 0;
  let previousLimit = 0;

  for (const b of brackets) {
    if (grossIncome > previousLimit) {
      const taxableInThisBracket = Math.min(grossIncome, b.limit) - previousLimit;
      tax += taxableInThisBracket * b.rate;
      previousLimit = b.limit;
    } else {
      break;
    }
  }
  return tax;
};

export const calculateMedicare = (grossIncome: number, config: FinancialYearConfig): number => {
  return grossIncome * config.tax.medicareRate;
};

export const calculateHecs = (repaymentIncome: number, config: FinancialYearConfig): number => {
  const { hecs } = config;

  // METHOD 1: MARGINAL (Universities Accord - FY25/26+)
  if (hecs.method === 'marginal' && hecs.marginal) {
    const { threshold, reversionThreshold, reversionRate, rates } = hecs.marginal;

    // 1. Below threshold?
    if (repaymentIncome <= threshold) return 0;

    // 2. Above reversion cliff (The "rich doctor" clause)?
    if (repaymentIncome >= reversionThreshold) {
      return repaymentIncome * reversionRate;
    }

    // 3. Marginal Calculation
    // Logic: Pay 15% on income between 67k and 125k, etc.
    let liability = 0;
    let previousLimit = threshold;

    for (const band of rates) {
      if (repaymentIncome > previousLimit) {
        const taxableInThisBand = Math.min(repaymentIncome, band.limit) - previousLimit;
        liability += taxableInThisBand * band.rate;
        liability += band.base; // Add any base if defined
        previousLimit = band.limit;
      }
    }
    return liability;
  }

  // METHOD 2: SLAB (Standard - FY24/25)
  // Fallback to slab if method is slab OR if brackets exist
  if (hecs.brackets) {
    for (const b of hecs.brackets) {
      if (repaymentIncome < b.limit) {
        return repaymentIncome * b.rate;
      }
    }
    // Top rate fallback
    return repaymentIncome * 0.10;
  }

  return 0;
};