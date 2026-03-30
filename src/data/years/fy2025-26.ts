import { FinancialYearConfig } from '../types';

export const FY2025_26: FinancialYearConfig = {
  meta: {
    id: 'fy25_26',
    label: '2025-26 Financial Year (Reform)',
    effectiveDate: '2025-07-01',
    atoLink: 'https://www.education.gov.au/higher-education-loan-program/resources/universities-accord-changes-help',
  },
  
  tax: {
    medicareRate: 0.02,
    // Stage 3 Tax Cuts (Legislated for 2024/25 and continuing into 25/26)
    brackets: [
      { limit: 18200, rate: 0, base: 0 },
      { limit: 45000, rate: 0.16, base: 0 },       
      { limit: 135000, rate: 0.30, base: 4288 },   
      { limit: 190000, rate: 0.37, base: 31288 },  
      { limit: Infinity, rate: 0.45, base: 51638 },
    ],
  },

  hecs: {
    method: 'marginal',
    marginal: {
      threshold: 67000,
      reversionThreshold: 179286, // The "Cliff" where it reverts to 10% of TOTAL income
      reversionRate: 0.10,
      rates: [
        // Band 1: $67,001 - $125,000 at 15%
        { limit: 125000, rate: 0.15, base: 0 },
        // Band 2: $125,001 - $179,285 at 17%
        { limit: 179285, rate: 0.17, base: 8700 } // 8700 is 15% of the (125k-67k) band
      ]
    }
  },

  super: {
    rate: 0.12, // 12.0%
    quarterlyCap: 62500 // Decreases to $62,500 per quarter in FY25/26
  },

  novated: {
    // Indexed predictions (Estimates used until official May release)
    lctThresholdEv: 91387,
    lctThresholdIce: 80567,
    
    // THE BIG CHANGE: Strict 3.5L/100km efficiency standard
    lctEfficiencyCutoff: 3.5, 

    luxuryDepreciationLimit: 69674,
    maxGstClaim: 6334, 
    fbtStatutoryRate: 0.20,
    
    fbtEvExempt: true,
    
    // THE SUNSET CLAUSE: PHEVs are NO LONGER EXEMPT in FY25/26
    fbtPhevExempt: false, 

    atoResiduals: {
      1: 0.6563,
      2: 0.5625,
      3: 0.4688,
      4: 0.3750,
      5: 0.2813
    }
  }
};