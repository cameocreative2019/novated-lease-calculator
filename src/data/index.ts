import { FY2024_25 } from './years/fy2024-25';
import { FY2025_26 } from './years/fy2025-26';
import { FinancialYearConfig } from './types';

export const CONFIGS: Record<string, FinancialYearConfig> = {
  'fy24_25': FY2024_25,
  'fy25_26': FY2025_26,
};

export const CURRENT_CONFIG_ID = 'fy24_25';

export const getFinancialConfig = (id: string = CURRENT_CONFIG_ID): FinancialYearConfig => {
  return CONFIGS[id] || CONFIGS[CURRENT_CONFIG_ID];
};

// NEW: Export the specific year config helper used by the Assumptions page
export const getYearConfig = (mode: string): FinancialYearConfig => {
  return CONFIGS[mode] || CONFIGS[CURRENT_CONFIG_ID];
};