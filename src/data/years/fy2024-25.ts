import { FinancialYearConfig } from '../types';

export const FY2024_25: FinancialYearConfig = {
  meta: {
    id: 'fy24_25',
    label: '2024-25 Financial Year',
    effectiveDate: '2024-07-01',
    atoLink: 'https://www.ato.gov.au/rates-and-calculators/tax-rates-australian-residents',
  },
  
  tax: {
    medicareRate: 0.02,
    brackets: [
      { limit: 18200, rate: 0, base: 0 },
      { limit: 45000, rate: 0.16, base: 0 },       
      { limit: 135000, rate: 0.30, base: 4288 },   
      { limit: 190000, rate: 0.37, base: 31288 },  
      { limit: Infinity, rate: 0.45, base: 51638 },
    ],
  },

  hecs: {
    method: 'slab',
    brackets: [
      { limit: 54435, rate: 0 },
      { limit: 62850, rate: 0.01 },
      { limit: 66620, rate: 0.02 },
      { limit: 70618, rate: 0.025 },
      { limit: 75140, rate: 0.03 },
      { limit: 80257, rate: 0.035 },
      { limit: 86045, rate: 0.04 },
      { limit: 92597, rate: 0.045 },
      { limit: 100013, rate: 0.05 },
      { limit: 108406, rate: 0.055 },
      { limit: 117902, rate: 0.06 },
      { limit: 128650, rate: 0.065 },
      { limit: 140817, rate: 0.07 },
      { limit: 154595, rate: 0.075 },
      { limit: 170209, rate: 0.08 },
      { limit: 187910, rate: 0.085 },
      { limit: 207969, rate: 0.09 },
      { limit: 230152, rate: 0.095 },
      { limit: Infinity, rate: 0.10 },
    ]
  },

  super: {
    rate: 0.115, // 11.5%
    quarterlyCap: 65070 // $65,070 per quarter
  },

  novated: {
    lctThresholdEv: 91387,
    lctThresholdIce: 80567,
    lctEfficiencyCutoff: 7.0, // Standard "Fuel Efficient" definition for FY24/25
    luxuryDepreciationLimit: 69674,
    maxGstClaim: 6334, 
    fbtStatutoryRate: 0.20,
    fbtEvExempt: true,
    fbtPhevExempt: true, // PHEVs are still exempt in FY24/25
    atoResiduals: {
      1: 0.6563,
      2: 0.5625,
      3: 0.4688,
      4: 0.3750,
      5: 0.2813
    }
  }
};