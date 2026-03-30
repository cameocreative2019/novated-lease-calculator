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

// NEW: Supports both the old "Slab" system and the new "Marginal" system
export interface HecsConfig {
  method: 'slab' | 'marginal';

  // Used for 'slab' method (FY24/25)
  brackets?: HecsBracket[];

  // Used for 'marginal' method (FY25/26 Universities Accord)
  marginal?: {
    threshold: number;         // e.g. 67,000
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
  lctEfficiencyCutoff: number;    // NEW: 7.0 (FY24) vs 3.5 (FY25) - Determines which threshold applies

  luxuryDepreciationLimit: number;
  maxGstClaim: number;

  fbtStatutoryRate: number;
  fbtEvExempt: boolean;           // BEV (Battery EV) Exempt?
  fbtPhevExempt: boolean;         // NEW: PHEV Exempt? (False in FY25/26 unless grandfathered)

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
  hecs: HecsConfig; // REFACTORED: Now an object, not just an array
  super: SuperConfig; // NEW: Single Source of Truth for Super
  novated: NovatedRules;
}